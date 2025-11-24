import mysql.connector
from mysql.connector import Error

DB_CONFIG = {
    'user': 'root',
    'password': '',
    'host': 'localhost',
    'database': 'finance_db'
}

def migrate_v2():
    print("--- Migrating Database to V2 (Categories & Budgets) ---")
    
    try:
        # Try to connect (using root/empty first, then fallback if needed - simplified for this script)
        try:
            conn = mysql.connector.connect(**DB_CONFIG)
        except Error:
            # Fallback to admin_finanzas if root fails
            DB_CONFIG['user'] = 'admin_finanzas'
            DB_CONFIG['password'] = 'password'
            conn = mysql.connector.connect(**DB_CONFIG)

        cursor = conn.cursor()
        
        # 1. Create Categories Table
        print("Creating 'categories' table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS categories (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT, -- NULL for system default categories
                name VARCHAR(50) NOT NULL,
                type ENUM('income', 'expense') NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        """)

        # 2. Create Budgets Table
        print("Creating 'budgets' table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS budgets (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                category_id INT NOT NULL,
                amount DECIMAL(10, 2) NOT NULL,
                month VARCHAR(7) NOT NULL, -- Format: 'YYYY-MM'
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
                UNIQUE KEY unique_budget (user_id, category_id, month)
            )
        """)

        # 3. Insert Default Categories (if table is empty)
        cursor.execute("SELECT COUNT(*) FROM categories")
        if cursor.fetchone()[0] == 0:
            print("Inserting default categories...")
            defaults = [
                ('Alimentación', 'expense'),
                ('Transporte', 'expense'),
                ('Vivienda', 'expense'),
                ('Servicios', 'expense'),
                ('Entretenimiento', 'expense'),
                ('Salud', 'expense'),
                ('Educación', 'expense'),
                ('Salario', 'income'),
                ('Otros', 'expense')
            ]
            for name, type_ in defaults:
                cursor.execute("INSERT INTO categories (name, type) VALUES (%s, %s)", (name, type_))

        conn.commit()
        print("Migration V2 completed successfully.")
        cursor.close()
        conn.close()
    except Error as e:
        print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate_v2()
