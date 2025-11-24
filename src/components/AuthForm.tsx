import React, { useState, useEffect } from "react";
import type { FinanceUser } from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

interface AuthFormProps {
    mode: "login" | "register";
    onAuthenticated: (user: FinanceUser) => void;
}

export function AuthForm({ mode, onAuthenticated }: AuthFormProps) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setError("");
    }, [mode]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        if (!email.trim() || !password.trim()) {
            setError("Email y contraseña son obligatorios.");
            setLoading(false);
            return;
        }

        if (mode === "register" && !name.trim()) {
            setError("El nombre es obligatorio para registrarse.");
            setLoading(false);
            return;
        }

        const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
        const payload =
            mode === "login"
                ? { email, password }
                : { email, password, name };

        try {
            const response = await fetch(`${API_BASE}${endpoint}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem("finance_user", JSON.stringify(data.user));
                onAuthenticated(data.user);
            } else {
                setError(data.error || "Error en la autenticación");
            }
        } catch (err) {
            setError("Error de conexión con el servidor");
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
                <div>
                    <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wide mb-1">
                        Nombre
                    </label>
                    <input
                        type="text"
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-50 placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                        placeholder="Ej: Juan Pérez"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </div>
            )}

            <div>
                <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wide mb-1">
                    Email
                </label>
                <input
                    type="email"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-50 placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                    placeholder="tucorreo@ejemplo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
            </div>

            <div>
                <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wide mb-1">
                    Contraseña
                </label>
                <input
                    type="password"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-50 placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </div>

            {error && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                    {error}
                </p>
            )}

            <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-blue-500 text-slate-950 text-sm font-semibold hover:bg-blue-400 shadow-md shadow-blue-900/70 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {loading ? "Procesando..." : mode === "login" ? "Ingresar" : "Crear cuenta"}
            </button>
        </form>
    );
}
