import mysql.connector
from mysql.connector import Error

credentials_to_try = [
    {'user': 'admin_finanzas', 'password': 'password', 'host': 'localhost', 'database': 'finance_db'},
    {'user': 'root', 'password': '', 'host': 'localhost', 'database': 'finance_db'},
    {'user': 'root', 'password': 'root', 'host': 'localhost', 'database': 'finance_db'},
    {'user': 'root', 'password': 'password', 'host': 'localhost', 'database': 'finance_db'},
]

def check_connection():
    print("--- Checking MySQL Connection ---")
    for creds in credentials_to_try:
        print(f"Trying user: {creds['user']}, password: '{creds['password']}' ...", end=" ")
        try:
            connection = mysql.connector.connect(**creds)
            if connection.is_connected():
                print("SUCCESS!")
                print(f"Connected to database: {creds['database']}")
                connection.close()
                return creds
        except Error as e:
            print(f"FAILED. Error: {e}")
            # Try without database if database doesn't exist
            if "Unknown database" in str(e):
                print(f"  -> Database '{creds['database']}' not found. Trying to connect without DB...", end=" ")
                try:
                    temp_creds = creds.copy()
                    del temp_creds['database']
                    connection = mysql.connector.connect(**temp_creds)
                    if connection.is_connected():
                        print("SUCCESS (Server only)!")
                        connection.close()
                        return creds # Return original creds, we'll create DB later
                except Error as e2:
                    print(f"FAILED. Error: {e2}")

    print("\nCould not connect with any common credentials.")
    return None

if __name__ == "__main__":
    valid_creds = check_connection()
    if valid_creds:
        print("\n--- VALID CREDENTIALS FOUND ---")
        print(valid_creds)
