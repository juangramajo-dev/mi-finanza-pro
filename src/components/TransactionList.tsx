import { TrendingUp, TrendingDown, Trash2 } from "lucide-react";
import type { Transaction } from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface TransactionListProps {
    transactions: Transaction[];
    onDelete: () => void;
}

export function TransactionList({ transactions, onDelete }: TransactionListProps) {

    const handleDeleteTransaction = async (id: number) => {
        if (!window.confirm("¿Eliminar transacción?")) return;
        try {
            await fetch(`${API_BASE}/transactions/${id}`, { method: "DELETE" });
            onDelete();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden">
            <div className="p-4 border-b border-slate-800">
                <h2 className="text-sm font-medium text-slate-200">Historial de Movimientos</h2>
            </div>
            <div className="divide-y divide-slate-800/50">
                {transactions.map((t) => (
                    <div key={t.id} className="flex items-center justify-between p-4 hover:bg-slate-900/80 transition-colors">
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${t.type === "income" ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
                                {t.type === "income" ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-200">{t.description}</p>
                                <p className="text-xs text-slate-500">{t.date} • {t.category}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className={`font-bold text-sm ${t.type === "income" ? "text-emerald-400" : "text-rose-400"}`}>
                                {t.type === "income" ? "+" : "-"}${t.amount.toLocaleString()}
                            </span>
                            <button onClick={() => handleDeleteTransaction(t.id)} className="text-slate-600 hover:text-rose-500">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                ))}
                {transactions.length === 0 && (
                    <div className="p-8 text-center text-slate-500 text-sm">No hay movimientos registrados</div>
                )}
            </div>
        </div>
    );
}
