import React, { useState } from "react";
import { DollarSign, Minus } from "lucide-react";
import type { TransactionFormData, Category } from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface AddTransactionModalProps {
    userId: string;
    categories: Category[];
    onClose: () => void;
    onSuccess: () => void;
}

export function AddTransactionModal({ userId, categories, onClose, onSuccess }: AddTransactionModalProps) {
    const [formData, setFormData] = useState<TransactionFormData>({
        amount: "",
        description: "",
        category: categories.length > 0 ? categories[0].name : "",
        type: "expense",
        date: new Date().toISOString().split("T")[0],
    });

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!userId || !formData.amount || !formData.description) return;

        try {
            const payload = {
                user_uid: userId,
                amount: parseFloat(formData.amount),
                description: formData.description,
                category: formData.category || (categories.length > 0 ? categories[0].name : "General"),
                type: formData.type,
                date: formData.date,
            };

            const res = await fetch(`${API_BASE}/transactions`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (res.ok) {
                onSuccess();
                onClose();
            } else {
                alert("Error al guardar");
            }
        } catch (error) {
            alert("Error de conexión");
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl">
                <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                    <h3 className="font-semibold text-slate-200">Nueva Transacción</h3>
                    <button onClick={onClose} className="text-slate-500 hover:text-white">
                        <Minus className="rotate-45" size={24} />
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                    <div className="flex bg-slate-800 p-1 rounded-lg">
                        <button
                            type="button"
                            onClick={() => setFormData({ ...formData, type: "expense" })}
                            className={`flex-1 py-2 rounded text-xs font-medium transition-all ${formData.type === "expense" ? "bg-rose-500 text-white" : "text-slate-400"}`}
                        >
                            Gasto
                        </button>
                        <button
                            type="button"
                            onClick={() => setFormData({ ...formData, type: "income" })}
                            className={`flex-1 py-2 rounded text-xs font-medium transition-all ${formData.type === "income" ? "bg-emerald-500 text-white" : "text-slate-400"}`}
                        >
                            Ingreso
                        </button>
                    </div>

                    <div>
                        <label className="text-xs text-slate-500 block mb-1">Monto</label>
                        <div className="relative">
                            <DollarSign className="absolute left-3 top-2.5 text-slate-500" size={16} />
                            <input
                                type="number"
                                step="0.01"
                                required
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                                placeholder="0.00"
                                value={formData.amount}
                                onChange={e => setFormData({ ...formData, amount: e.target.value })}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-xs text-slate-500 block mb-1">Descripción</label>
                        <input
                            type="text"
                            required
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                            placeholder="Ej: Supermercado"
                            value={formData.description}
                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="text-xs text-slate-500 block mb-1">Categoría</label>
                        <select
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                            value={formData.category}
                            onChange={e => setFormData({ ...formData, category: e.target.value })}
                        >
                            {categories
                                .filter(c => c.type === formData.type)
                                .map(c => (
                                    <option key={c.id} value={c.name}>{c.name}</option>
                                ))
                            }
                        </select>
                    </div>

                    <div>
                        <label className="text-xs text-slate-500 block mb-1">Fecha</label>
                        <input
                            type="date"
                            required
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                            value={formData.date}
                            onChange={e => setFormData({ ...formData, date: e.target.value })}
                        />
                    </div>

                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg font-medium transition-colors">
                        Guardar Transacción
                    </button>
                </form>
            </div>
        </div>
    );
}
