import React, { useState, useMemo, useEffect } from "react";
import "./index.css";
import { supabase } from "./lib/supabase";
import {
  Coffee,
  Plus,
  Trash2,
  Users,
  ShoppingCart,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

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
const MAX_CAPSULES = 100;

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
    const { data } = await supabase.from("flavors").select("*").order("name");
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
    const summary: Record<string, { displayName: string; items: Order[]; totalCapsules: number; totalValue: number }> = {};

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

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-800 font-sans pb-12">
      <header className="bg-gradient-to-r from-amber-800 to-amber-950 text-white shadow-lg sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <Coffee className="w-10 h-10 text-amber-400" />
              <div>
                <h1 className="text-2xl font-bold">Café Coletivo</h1>
                <p className="text-amber-200 text-sm">Fechamento de Caixa: Dolce Gusto</p>
              </div>
            </div>
            <div className="bg-black/20 rounded-xl p-4 w-full md:w-96 backdrop-blur-sm border border-white/10">
              <div className="flex justify-between items-end mb-2">
                <div>
                  <p className="text-xs text-amber-200 uppercase tracking-wider font-semibold">Progresso da Caixa</p>
                  <p className="text-2xl font-bold flex items-center gap-2">
                    {totalCapsules} <span className="text-lg font-normal text-white/70">/ {MAX_CAPSULES} caps</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-amber-200 uppercase tracking-wider font-semibold">Valor Total</p>
                  <p className="text-xl font-bold text-amber-400">{formatCurrency(totalValue)}</p>
                </div>
              </div>

              <div className="h-3 w-full bg-black/40 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ease-out ${isBoxFull ? "bg-green-500" : "bg-amber-500"}`}
                  style={{ width: `${(totalCapsules / MAX_CAPSULES) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">

        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-6">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-amber-900">
              <Plus className="w-5 h-5" /> Adicionar Pedido
            </h2>

            {isBoxFull ? (
              <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-xl flex items-start gap-3">
                <CheckCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold">Pedido Completo!</h3>
                  <p className="text-sm mt-1">(100/100 cápsulas) - A caixa está pronta para fechamento e faturamento.</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddOrder} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-600 mb-1">Nome do Colaborador</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Gabriel Agapio"
                    className="w-full rounded-lg border-neutral-300 shadow-sm px-4 py-2 border focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-600 mb-1">Sabor da Bebida</label>
                  <select
                    value={selectedFlavor}
                    onChange={(e) => setSelectedFlavor(e.target.value)}
                    className="w-full rounded-lg border-neutral-300 shadow-sm px-4 py-2 border focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
                  >
                    <option value="" disabled>Selecione um sabor...</option>
                    {flavors.map((flavor) => (
                      <option key={flavor.id} value={flavor.id}>
                        {flavor.name} ({flavor.capsules_per_drink === 1 ? "1 cápsula" : "2 cápsulas"}) - {formatCurrency(flavor.price)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-600 mb-1">Quantidade de Bebidas</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full rounded-lg border-neutral-300 shadow-sm px-4 py-2 border focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
                  />
                  {selectedFlavor && (() => {
                    const f = flavors.find((fl) => fl.id === selectedFlavor);
                    return f ? (
                      <p className="text-xs text-neutral-500 mt-2">
                        Consome: <strong className="text-amber-700">{quantity * f.capsules_per_drink}</strong> cápsulas do limite total.
                      </p>
                    ) : null;
                  })()}
                </div>

                {errorMsg && (
                  <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 px-4 rounded-lg transition-colors shadow-md flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-5 h-5" />
                  Adicionar ao Pedido
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 overflow-hidden">
            <div className="bg-neutral-50 border-b border-neutral-200 p-6 flex justify-between items-center">
              <h2 className="text-lg font-bold text-neutral-800 flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-700" /> Resumo do Rateio
              </h2>
            </div>

            {collaboratorSummary.length === 0 ? (
              <div className="p-12 text-center text-neutral-400">
                <Coffee className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>Nenhum pedido adicionado ainda.</p>
                <p className="text-sm">Os pedidos aparecerão aqui agrupados por colaborador.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-neutral-50 text-neutral-500 text-xs uppercase tracking-wider">
                      <th className="px-6 py-4 font-medium">Colaborador</th>
                      <th className="px-6 py-4 font-medium">Pedidos Detalhados</th>
                      <th className="px-6 py-4 font-medium text-center">Cápsulas Físicas</th>
                      <th className="px-6 py-4 font-medium text-right">Valor a Pagar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {collaboratorSummary.map((collab, index) => (
                      <tr key={index} className="hover:bg-neutral-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-bold text-neutral-800">{collab.displayName}</div>
                        </td>
                        <td className="px-6 py-4">
                          <ul className="space-y-2">
                            {collab.items.map((item: Order) => (
                              <li key={item.id} className="text-sm flex items-center justify-between group">
                                <span className="text-neutral-600">
                                  <span className="font-medium">{item.quantity}x</span> {item.flavor_name}
                                  <span className="text-xs text-neutral-400 ml-1">
                                    ({item.flavor_type === "single" ? "Única" : "Dupla"})
                                  </span>
                                </span>
                                <button
                                  onClick={() => handleRemoveOrder(item.id)}
                                  className="text-neutral-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                                  title="Remover este item"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center bg-neutral-100 text-neutral-700 font-bold px-3 py-1 rounded-full text-sm">
                            {collab.totalCapsules} un
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="font-bold text-emerald-600">
                            {formatCurrency(collab.totalValue)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-amber-50">
                    <tr>
                      <td colSpan={2} className="px-6 py-4 text-right font-bold text-amber-900">
                        TOTAL GERAL:
                      </td>
                      <td className="px-6 py-4 text-center font-bold text-amber-900">
                        {totalCapsules} / {MAX_CAPSULES} un
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-emerald-700 text-lg">
                        {formatCurrency(totalValue)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}