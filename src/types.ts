export type TransactionType = "income" | "expense";

export interface Transaction {
    id: number;
    user_uid: string;
    amount: number;
    description: string;
    category: string;
    type: TransactionType;
    date: string;
    dateObj?: Date;
}

export interface Category {
    id: number;
    user_id: number | null; // null = system default
    name: string;
    type: TransactionType;
}

export interface Budget {
    id: number;
    category_id: number;
    category_name: string;
    amount: number;
    month: string;
}

export interface TransactionFormData {
    amount: string;
    description: string;
    category: string;
    type: TransactionType;
    date: string;
}

export interface FinanceUser {
    id: string;
    name: string;
    email: string;
    createdAt: string;
}

export type ViewType = "dashboard" | "transactions" | "budgets" | "settings";
