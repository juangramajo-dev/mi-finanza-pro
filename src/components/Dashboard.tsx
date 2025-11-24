import { useMemo } from "react";
import { PieChart as PieChartIcon, Target } from "lucide-react";
import {
    PieChart,
    Pie,
    Cell,
    ResponsiveContainer,
    Tooltip,
    Legend,
} from "recharts";
import type { Transaction, Budget } from "../types";

const CHART_COLORS = [
    "#0088FE",
    "#00C49F",
    "#FFBB28",
    "#FF8042",
    "#8884d8",
    "#82ca9d",
    "#ff6b6b",
    "#4ecdc4",
];

interface DashboardProps {
    transactions: Transaction[];
    budgets: Budget[];
    currentMonth: string;
    setCurrentMonth: (month: string) => void;
}

export function Dashboard({ transactions, budgets, currentMonth, setCurrentMonth }: DashboardProps) {

    // Filter transactions by selected month
    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => t.date.startsWith(currentMonth));
    }, [transactions, currentMonth]);

    const summary = useMemo(() => {
        let income = 0;
        let expense = 0;
        filteredTransactions.forEach((t) => {
            if (t.type === "income") income += t.amount;
            else expense += t.amount;
        });
        return { income, expense, balance: income - expense };
    }, [filteredTransactions]);

    const expensesByCategory = useMemo(() => {
        const map: Record<string, number> = {};
        filteredTransactions
            .filter((t) => t.type === "expense")
            .forEach((t) => {
                map[t.category] = (map[t.category] || 0) + t.amount;
            });
        return map;
    }, [filteredTransactions]);

    const chartData = useMemo(() => {
        return Object.keys(expensesByCategory).map((key) => ({
            name: key,
            value: expensesByCategory[key],
        }));
    }, [expensesByCategory]);

    return (
        <>
            {/* Month Filter */}
            <div className="flex justify-end mb-4">
                <input
                    type="month"
                    value={currentMonth}
                    onChange={(e) => setCurrentMonth(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1 text-sm text-slate-200 outline-none focus:border-blue-500"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-5">
                    <p className="text-xs font-medium uppercase text-slate-400 mb-1">Saldo Total ({currentMonth})</p>
                    <h3 className={`text-3xl font-semibold ${summary.balance >= 0 ? "text-blue-400" : "text-rose-400"}`}>
                        ${summary.balance.toLocaleString()}
                    </h3>
                </div>
                <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-950/30 to-slate-950 p-5">
                    <p className="text-xs font-medium uppercase text-emerald-400/70 mb-1">Ingresos</p>
                    <h3 className="text-2xl font-semibold text-emerald-300">${summary.income.toLocaleString()}</h3>
                </div>
                <div className="rounded-2xl border border-rose-500/20 bg-gradient-to-br from-rose-950/30 to-slate-950 p-5">
                    <p className="text-xs font-medium uppercase text-rose-400/70 mb-1">Gastos</p>
                    <h3 className="text-2xl font-semibold text-rose-300">${summary.expense.toLocaleString()}</h3>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div className="h-80 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 flex flex-col">
                    <h3 className="text-sm font-medium text-slate-200 mb-4 flex items-center gap-2">
                        <PieChartIcon size={16} /> Gastos por Categoría
                    </h3>
                    <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {chartData.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(val) => `$${val}`}
                                    contentStyle={{ backgroundColor: "#020617", borderRadius: 8, border: "1px solid #1e293b" }}
                                />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="h-80 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 flex flex-col">
                    <h3 className="text-sm font-medium text-slate-200 mb-4 flex items-center gap-2">
                        <Target size={16} /> Progreso de Presupuestos
                    </h3>
                    <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                        {budgets.length === 0 ? (
                            <p className="text-center text-slate-500 text-sm py-10">No hay presupuestos definidos para este mes</p>
                        ) : (
                            budgets.map(b => {
                                const spent = expensesByCategory[b.category_name] || 0;
                                const percent = Math.min((spent / b.amount) * 100, 100);
                                const isOver = spent > b.amount;

                                return (
                                    <div key={b.id} className="space-y-1">
                                        <div className="flex justify-between text-xs">
                                            <span className="text-slate-300">{b.category_name}</span>
                                            <span className={isOver ? "text-rose-400" : "text-slate-400"}>
                                                ${spent} / ${b.amount}
                                            </span>
                                        </div>
                                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${isOver ? "bg-rose-500" : "bg-blue-500"}`}
                                                style={{ width: `${percent}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
