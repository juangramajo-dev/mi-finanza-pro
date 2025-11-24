import { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Wallet,
  List,
  LayoutDashboard,
  Settings,
  Target,
} from "lucide-react";

import type { Transaction, Category, Budget, ViewType } from "./types";
import { AuthForm } from "./components/AuthForm";
import { Dashboard } from "./components/Dashboard";
import { TransactionList } from "./components/TransactionList";
import { BudgetView } from "./components/BudgetView";
import { CategoryManager } from "./components/CategoryManager";
import { AddTransactionModal } from "./components/AddTransactionModal";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function FinanceManager() {
  // Auth State
  const [userId, setUserId] = useState<string>("");
  const [userName, setUserName] = useState<string>("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");

  // Data State
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);

  // UI State
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewType>("dashboard");
  const [showAddModal, setShowAddModal] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

  // --- LIFECYCLE ---

  useEffect(() => {
    const storedUser = localStorage.getItem("finance_user");
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        if (user && user.id) {
          setUserId(user.id);
          setUserName(user.name);
        }
      } catch {
        localStorage.removeItem("finance_user");
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (userId) {
      fetchData();
    }
  }, [userId, currentMonth]);

  // --- API CALLS ---

  const fetchData = async () => {
    setLoading(true);
    await Promise.all([fetchTransactions(), fetchCategories(), fetchBudgets()]);
    setLoading(false);
  };

  const fetchTransactions = async () => {
    try {
      const res = await fetch(`${API_BASE}/transactions?user_uid=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setTransactions(
          data.map((t: any) => ({
            ...t,
            amount: parseFloat(t.amount),
            dateObj: new Date(t.date),
          }))
        );
      }
    } catch (err) {
      console.error("Error fetching transactions", err);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_BASE}/categories?user_uid=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      }
    } catch (err) {
      console.error("Error fetching categories", err);
    }
  };

  const fetchBudgets = async () => {
    try {
      const res = await fetch(`${API_BASE}/budgets?user_uid=${userId}&month=${currentMonth}`);
      if (res.ok) {
        const data = await res.json();
        setBudgets(data);
      }
    } catch (err) {
      console.error("Error fetching budgets", err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("finance_user");
    setUserId("");
    setUserName("");
    setTransactions([]);
  };

  // --- CALCULATIONS ---

  const expensesByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    // Filter transactions by current month for budget comparison
    transactions
      .filter((t) => t.type === "expense" && t.date.startsWith(currentMonth))
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return map;
  }, [transactions, currentMonth]);

  // --- RENDER ---

  if (loading && !userId)
    return (
      <div className="flex h-screen items-center justify-center text-gray-500 bg-slate-950">
        Cargando sistema...
      </div>
    );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-sans pb-20 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/70 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 ring-1 ring-blue-500/30">
              <Wallet className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-lg font-semibold tracking-tight">
                MiFinanza <span className="text-blue-400">Pro</span>
              </h1>
            </div>
          </div>
          {userId && (
            <div className="flex items-center gap-4">
              <span className="text-xs text-slate-400 hidden sm:block">
                Hola, {userName}
              </span>
              <button
                onClick={handleLogout}
                className="text-xs text-rose-400 hover:text-rose-300"
              >
                Salir
              </button>
            </div>
          )}
        </div>
      </header>

      {/* AUTH SCREEN */}
      {!userId && (
        <main className="max-w-md mx-auto px-4 py-10">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 shadow-xl p-6 space-y-6">
            <div className="flex bg-slate-800/80 p-1 rounded-xl text-xs font-medium">
              <button
                onClick={() => setAuthMode("login")}
                className={`flex-1 py-2 rounded-lg transition-all ${authMode === "login" ? "bg-blue-500 text-slate-950" : "text-slate-300"}`}
              >
                Ingresar
              </button>
              <button
                onClick={() => setAuthMode("register")}
                className={`flex-1 py-2 rounded-lg transition-all ${authMode === "register" ? "bg-slate-50 text-slate-950" : "text-slate-300"}`}
              >
                Crear cuenta
              </button>
            </div>
            <AuthForm
              mode={authMode}
              onAuthenticated={(user) => {
                setUserId(user.id);
                setUserName(user.name);
              }}
            />
          </div>
        </main>
      )}

      {/* MAIN APP */}
      {userId && (
        <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">

          {/* NAVIGATION TABS */}
          <div className="flex overflow-x-auto gap-2 pb-2 no-scrollbar">
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "transactions", label: "Movimientos", icon: List },
              { id: "budgets", label: "Presupuestos", icon: Target },
              { id: "settings", label: "Categorías", icon: Settings },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setView(item.id as ViewType)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${view === item.id
                  ? "bg-slate-800 text-blue-400 ring-1 ring-blue-500/30"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                  }`}
              >
                <item.icon size={16} />
                {item.label}
              </button>
            ))}
          </div>

          {/* VIEWS */}
          {view === "dashboard" && (
            <Dashboard
              transactions={transactions}
              budgets={budgets}
              currentMonth={currentMonth}
              setCurrentMonth={setCurrentMonth}
            />
          )}

          {view === "transactions" && (
            <TransactionList
              transactions={transactions}
              onDelete={fetchTransactions}
            />
          )}

          {view === "budgets" && (
            <BudgetView
              userId={userId}
              categories={categories}
              budgets={budgets}
              expensesByCategory={expensesByCategory}
              currentMonth={currentMonth}
              setCurrentMonth={setCurrentMonth}
              onUpdate={fetchBudgets}
            />
          )}

          {view === "settings" && (
            <CategoryManager
              userId={userId}
              categories={categories}
              onUpdate={fetchCategories}
            />
          )}

        </main>
      )}

      {/* FAB ADD BUTTON */}
      {userId && (
        <button
          onClick={() => setShowAddModal(true)}
          className="fixed right-6 bottom-6 bg-blue-500 hover:bg-blue-400 text-white p-4 rounded-full shadow-lg shadow-blue-900/50 transition-transform hover:scale-105 active:scale-95 z-30"
        >
          <Plus size={24} />
        </button>
      )}

      {/* MODAL ADD TRANSACTION */}
      {showAddModal && (
        <AddTransactionModal
          userId={userId}
          categories={categories}
          onClose={() => setShowAddModal(false)}
          onSuccess={fetchTransactions}
        />
      )}
    </div>
  );
}
