import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { Category, TransactionType } from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface CategoryManagerProps {
    userId: string;
    categories: Category[];
    onUpdate: () => void;
}

export function CategoryManager({ userId, categories, onUpdate }: CategoryManagerProps) {

    const handleAddCategory = async (name: string, type: TransactionType) => {
        if (!name.trim()) return;
        try {
            const res = await fetch(`${API_BASE}/categories`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ user_uid: userId, name, type }),
            });
            if (res.ok) onUpdate();
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteCategory = async (id: number) => {
        if (!window.confirm("¿Eliminar categoría?")) return;
        try {
            await fetch(`${API_BASE}/categories/${id}`, { method: "DELETE" });
            onUpdate();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-6">
            <h2 className="text-lg font-semibold text-slate-200">Gestionar Categorías</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Add Category */}
                <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 h-fit">
                    <h3 className="text-sm font-medium text-slate-300 mb-4">Nueva Categoría</h3>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            const form = e.target as any;
                            handleAddCategory(form.catName.value, form.catType.value);
                            form.reset();
                        }}
                        className="space-y-4"
                    >
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Nombre</label>
                            <input name="catName" type="text" required className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-blue-500" placeholder="Ej: Inversiones" />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Tipo</label>
                            <select name="catType" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-blue-500">
                                <option value="expense">Gasto</option>
                                <option value="income">Ingreso</option>
                            </select>
                        </div>
                        <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg text-sm font-medium transition-colors">
                            Agregar Categoría
                        </button>
                    </form>
                </div>

                {/* List Categories */}
                <div className="space-y-4">
                    <h3 className="text-sm font-medium text-slate-300">Mis Categorías</h3>
                    <div className="space-y-2">
                        {categories.map(cat => (
                            <div key={cat.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-800 bg-slate-900/30">
                                <div className="flex items-center gap-3">
                                    <span className={`w-2 h-2 rounded-full ${cat.type === "income" ? "bg-emerald-400" : "bg-rose-400"}`} />
                                    <span className="text-sm text-slate-300">{cat.name}</span>
                                    {cat.user_id === null && <span className="text-[10px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded">Sistema</span>}
                                </div>
                                {cat.user_id !== null && (
                                    <button onClick={() => handleDeleteCategory(cat.id)} className="text-slate-600 hover:text-rose-500">
                                        <Trash2 size={14} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
