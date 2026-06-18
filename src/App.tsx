import React, { useState, useMemo, useEffect } from "react";
import "./index.css";
import {
  Coffee,
  Plus,
  Trash2,
  Users,
  ShoppingCart,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { supabase } from "./lib/supabase";

const MAX_CAPSULES = 100;

type Flavor = {
  id: string;
  name: string;
  type: string;
  capsules_per_drink: number;
  price: number;
};

type Order = {
  id: string;
  collaborator_name: string;
  flavor_id: string;
  flavor_name: string;
  flavor_type: string;
  quantity: number;
  capsules_count: number;
  total_value: number;
};

export default function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [flavors, setFlavors] = useState<Flavor[]>([]);
  const [name, setName] = useState("");
  const [selectedFlavor, setSelectedFlavor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    loadFlavors();
    loadOrders();
  }, []);

  async function loadFlavors() {
    const { data, error } = await supabase
      .from("flavors")
      .select("*")
      .order("name");

    if (error) {
      console.error(error);
      return;
    }

    setFlavors(data || []);
  }

  async function loadOrders() {
    const { data, error } = await supabase
      .from("orders")
      .select("*");

    if (error) {
      console.error(error);
      return;
    }

    setOrders(data || []);
  }

  const totalCapsules = useMemo(() => {
    return orders.reduce(
      (total, order) => total + order.capsules_count,
      0
    );
  }, [orders]);

  const totalValue = useMemo(() => {
    return orders.reduce(
      (total, order) => total + Number(order.total_value),
      0
    );
  }, [orders]);

  const isBoxFull = totalCapsules >= MAX_CAPSULES;
  const remainingCapsules = MAX_CAPSULES - totalCapsules;

  const collaboratorSummary = useMemo(() => {
    const summary: Record<string, any> = {};

    orders.forEach((order) => {
      const key = order.collaborator_name
        .trim()
        .toLowerCase();

      if (!summary[key]) {
        summary[key] = {
          displayName: order.collaborator_name,
          items: [],
          totalCapsules: 0,
          totalValue: 0,
        };
      }

      summary[key].items.push(order);
      summary[key].totalCapsules += order.capsules_count;
      summary[key].totalValue += Number(order.total_value);
    });

    return Object.values(summary);
  }, [orders]);

  const handleAddOrder = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    setErrorMsg("");

    if (
      !name.trim() ||
      !selectedFlavor ||
      quantity <= 0
    ) {
      setErrorMsg(
        "Por favor, preencha todos os campos corretamente."
      );
      return;
    }

    const flavor = flavors.find(
      (f) => f.id === selectedFlavor
    );

    if (!flavor) return;

    const capsulesNeeded =
      quantity * flavor.capsules_per_drink;

    if (
      totalCapsules + capsulesNeeded >
      MAX_CAPSULES
    ) {
      setErrorMsg(
        `Erro: Esse pedido requer ${capsulesNeeded} cápsulas, mas restam apenas ${remainingCapsules}.`
      );
      return;
    }

    const { error } = await supabase
      .from("orders")
      .insert({
        collaborator_name: name.trim(),
        flavor_id: flavor.id,
        flavor_name: flavor.name,
        flavor_type: flavor.type,
        quantity,
        capsules_count: capsulesNeeded,
        total_value: quantity * flavor.price,
      });

    if (error) {
      console.error(error);
      setErrorMsg(
        "Erro ao salvar pedido."
      );
      return;
    }

    await loadOrders();

    setSelectedFlavor("");
    setQuantity(1);
  };

  const handleRemoveOrder = async (
    orderId: string
  ) => {
    const { error } = await supabase
      .from("orders")
      .delete()
      .eq("id", orderId);

    if (error) {
      console.error(error);
      return;
    }

    await loadOrders();
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat(
      "pt-BR",
      {
        style: "currency",
        currency: "BRL",
      }
    ).format(value);
  };