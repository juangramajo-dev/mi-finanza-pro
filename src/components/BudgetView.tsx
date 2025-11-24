import { Save } from "lucide-react";
import type { Budget, Category } from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface BudgetViewProps {
    userId: string;
    categories: Category[];
    budgets: Budget[];
    expensesByCategory: Record<string, number>;
    currentMonth: string;
    setCurrentMonth: (month: string) => void;
    onUpdate: () => void;
}

export function BudgetView({
    userId,
    categories,
    budgets,
    expensesByCategory,
    currentMonth,
    setCurrentMonth,
    onUpdate
}: BudgetViewProps) {

    const handleSetBudget = async (categoryId: number, amount: number) => {
        try {
            const res = await fetch(`${API_BASE}/budgets`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_uid: userId,
                    category_id: categoryId,
                    amount,
                    month: currentMonth,
                }),
            });
            if (res.ok) onUpdate();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-200">Presupuestos Mensuales</h2>
                <input
                    type="month"
                    value={currentMonth}
                    onChange={(e) => setCurrentMonth(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1 text-sm text-slate-200 outline-none focus:border-blue-500"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.filter(c => c.type === "expense").map(cat => {
                    const budget = budgets.find(b => b.category_id === cat.id);
                    const spent = expensesByCategory[cat.name] || 0;

                    return (
                        <div key={cat.id} className="p-4 rounded-2xl border border-slate-800 bg-slate-900/50 space-y-3">
                            <div className="flex justify-between items-start">
                                <h3 className="font-medium text-slate-200">{cat.name}</h3>
                                {budget && (
                                    <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-400">
                                        Meta: ${budget.amount}
                                    </span>
                                )}
                            </div>

                            {budget ? (
                                <div className="space-y-2">
                                    <div className="flex justify-between text-xs text-slate-400">
                                        <span>Gastado: ${spent}</span>
                                        <span>Restante: ${Math.max(budget.amount - spent, 0)}</span>
                                    </div>
                                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${spent > budget.amount ? "bg-rose-500" : "bg-blue-500"}`}
                                            style={{ width: `${Math.min((spent / budget.amount) * 100, 100)}%` }}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <p className="text-xs text-slate-500">Sin presupuesto definido</p>
                            )}

                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const val = (e.target as any).amount.value;
                                    if (val) handleSetBudget(cat.id, parseFloat(val));
                                }}
                                className="flex gap-2 mt-2"
                            >
                                <input
                                    name="amount"
                                    type="number"
                                    placeholder="Fijar meta..."
                                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200"
                                    defaultValue={budget?.amount}
                                />
                                <button type="submit" className="bg-blue-500/20 text-blue-400 p-1 rounded hover:bg-blue-500/30">
                                    <Save size={14} />
                                </button>
                            </form>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
