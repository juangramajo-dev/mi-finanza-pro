import mysql.connector
from mysql.connector import Error
import sys

# Default credentials (will be overwritten if passed as args or found)
DB_CONFIG = {
    'user': 'root',
    'password': '',
    'host': 'localhost',
    'database': 'finance_db'
}

def migrate_db(config):
    print(f"--- Migrating Database using user: {config['user']} ---")
    
    # 1. Connect to Server (create DB if needed)
    try:
        conn = mysql.connector.connect(
            user=config['user'],
            password=config['password'],
            host=config['host']
        )
        cursor = conn.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {config['database']}")
        print(f"Database '{config['database']}' ensured.")
        conn.close()
    except Error as e:
        print(f"Error connecting to server: {e}")
        return

    # 2. Connect to DB and Update Schema
    try:
        conn = mysql.connector.connect(**config)
        cursor = conn.cursor()
        
        # Update Users Table
        print("Updating 'users' table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                firebase_uid VARCHAR(128) UNIQUE, 
                email VARCHAR(255) NOT NULL UNIQUE,
                password_hash VARCHAR(255),
                name VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Check if columns exist, if not add them (for existing tables)
        cursor.execute("DESCRIBE users")
        columns = [row[0] for row in cursor.fetchall()]
        
        if 'password_hash' not in columns:
            print("Adding 'password_hash' column...")
            cursor.execute("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)")
            
        if 'name' not in columns:
            print("Adding 'name' column...")
            cursor.execute("ALTER TABLE users ADD COLUMN name VARCHAR(100)")

        # Ensure email is unique if not already
        # (Skipping complex index checks for brevity, assuming basic structure)

        conn.commit()
        print("Migration completed successfully.")
        cursor.close()
        conn.close()
    except Error as e:
        print(f"Migration failed: {e}")

if __name__ == "__main__":
    # You can pass args here if needed, or just edit the dict above
    migrate_db(DB_CONFIG)
