from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
from werkzeug.security import generate_password_hash, check_password_hash
import os
from datetime import datetime

app = Flask(__name__)
CORS(app)

# Configuración de conexión a MySQL
def get_db_connection():
    try:
        # Intentamos conectar con credenciales comunes si fallan las primeras
        creds_list = [
            {'user': 'root', 'password': '', 'host': 'localhost', 'database': 'finance_db'},
            {'user': 'root', 'password': 'root', 'host': 'localhost', 'database': 'finance_db'},
            {'user': 'admin_finanzas', 'password': 'password', 'host': 'localhost', 'database': 'finance_db'},
        ]
        
        for creds in creds_list:
            try:
                connection = mysql.connector.connect(**creds)
                if connection.is_connected():
                    return connection
            except Error:
                continue
                
        return None
    except Error as e:
        print(f"Error conectando a MySQL: {e}")
        return None

@app.route('/')
def home():
    return "✅ ¡El servidor Backend (Python + MySQL) está funcionando correctamente!"

# --- AUTH ENDPOINTS ---

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    name = data.get('name')
    
    if not email or not password or not name:
        return jsonify({'error': 'Faltan datos obligatorios'}), 400
        
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Error de conexión a BD'}), 500
        
    try:
        cursor = conn.cursor(dictionary=True)
        
        # Verificar si ya existe
        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cursor.fetchone():
            return jsonify({'error': 'El email ya está registrado'}), 409
            
        # Crear usuario
        hashed_password = generate_password_hash(password)
        # Generamos un firebase_uid dummy para compatibilidad o uso futuro
        firebase_uid = "user_" + datetime.now().strftime("%Y%m%d%H%M%S")
        
        cursor.execute(
            "INSERT INTO users (email, password_hash, name, firebase_uid) VALUES (%s, %s, %s, %s)",
            (email, hashed_password, name, firebase_uid)
        )
        conn.commit()
        user_id = cursor.lastrowid
        
        return jsonify({
            'message': 'Usuario registrado exitosamente',
            'user': {
                'id': str(user_id),
                'name': name,
                'email': email,
                'uid': firebase_uid,
                'createdAt': datetime.now().isoformat()
            }
        }), 201
    except Error as e:
        return jsonify({'error': str(e)}), 500
    finally:
        if conn.is_connected():
            cursor.close()
            conn.close()

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    
    if not email or not password:
        return jsonify({'error': 'Email y contraseña requeridos'}), 400
        
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Error de conexión a BD'}), 500
        
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id, name, email, password_hash, firebase_uid, created_at FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()
        
        if user and check_password_hash(user['password_hash'], password):
            return jsonify({
                'message': 'Login exitoso',
                'user': {
                    'id': str(user['id']),
                    'name': user['name'],
                    'email': user['email'],
                    'uid': user['firebase_uid'],
                    'createdAt': str(user['created_at'])
                }
            }), 200
        else:
            return jsonify({'error': 'Credenciales inválidas'}), 401
    except Error as e:
        return jsonify({'error': str(e)}), 500
    finally:
        if conn.is_connected():
            cursor.close()
            conn.close()

# --- TRANSACTIONS ENDPOINTS ---

@app.route('/api/transactions', methods=['GET'])
def get_transactions():
    user_uid = request.args.get('user_uid')
    if not user_uid:
        return jsonify({'error': 'Usuario no identificado'}), 401

    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor(dictionary=True)
            
            if str(user_uid).isdigit():
                 query_user = "SELECT id FROM users WHERE id = %s"
            else:
                 query_user = "SELECT id FROM users WHERE firebase_uid = %s"
                 
            cursor.execute(query_user, (user_uid,))
            user = cursor.fetchone()
            
            if user:
                query = "SELECT * FROM transactions WHERE user_id = %s ORDER BY date DESC, created_at DESC"
                cursor.execute(query, (user['id'],))
                transactions = cursor.fetchall()
                
                for t in transactions:
                    t['date'] = str(t['date'])
                    t['created_at'] = str(t['created_at'])
                    if 'amount' in t:
                        t['amount'] = float(t['amount'])
                    
                cursor.close()
                conn.close()
                return jsonify(transactions)
            else:
                return jsonify([]) 
        except Error as e:
            return jsonify({'error': str(e)}), 500
    return jsonify({'error': 'Error de conexión a BD'}), 500

@app.route('/api/transactions', methods=['POST'])
def add_transaction():
    data = request.json
    conn = get_db_connection()
    
    if conn:
        try:
            cursor = conn.cursor()
            
            user_uid = data['user_uid']
            if str(user_uid).isdigit():
                 cursor.execute("SELECT id FROM users WHERE id = %s", (user_uid,))
            else:
                 cursor.execute("SELECT id FROM users WHERE firebase_uid = %s", (user_uid,))
            
            user = cursor.fetchone()
            
            if not user:
                return jsonify({'error': 'Usuario no encontrado'}), 404
                
            user_id = user[0]

            query = """
                INSERT INTO transactions (user_id, amount, description, category, type, date)
                VALUES (%s, %s, %s, %s, %s, %s)
            """
            values = (user_id, data['amount'], data['description'], data['category'], data['type'], data['date'])
            
            cursor.execute(query, values)
            conn.commit()
            new_id = cursor.lastrowid
            cursor.close()
            conn.close()
            return jsonify({'message': 'Transacción guardada', 'id': new_id}), 201
        except Error as e:
            print("Error SQL:", e)
            return jsonify({'error': str(e)}), 500

@app.route('/api/transactions/<int:id>', methods=['DELETE'])
def delete_transaction(id):
    conn = get_db_connection()
    if conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM transactions WHERE id = %s", (id,))
        conn.commit()
        cursor.close()
        conn.close()
        return jsonify({'message': 'Eliminado correctamente'})
    return jsonify({'error': 'Error de conexión'}), 500

# --- CATEGORIES ENDPOINTS ---

@app.route('/api/categories', methods=['GET'])
def get_categories():
    user_uid = request.args.get('user_uid')
    if not user_uid:
        return jsonify({'error': 'Usuario no identificado'}), 401

    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor(dictionary=True)
            
            # Get User ID
            if str(user_uid).isdigit():
                 cursor.execute("SELECT id FROM users WHERE id = %s", (user_uid,))
            else:
                 cursor.execute("SELECT id FROM users WHERE firebase_uid = %s", (user_uid,))
            user = cursor.fetchone()
            
            if user:
                # Fetch System Defaults (user_id IS NULL) AND User Custom Categories
                query = "SELECT * FROM categories WHERE user_id IS NULL OR user_id = %s ORDER BY type, name"
                cursor.execute(query, (user['id'],))
                categories = cursor.fetchall()
                cursor.close()
                conn.close()
                return jsonify(categories)
            else:
                return jsonify([])
        except Error as e:
            return jsonify({'error': str(e)}), 500
    return jsonify({'error': 'Error de conexión a BD'}), 500

@app.route('/api/categories', methods=['POST'])
def add_category():
    data = request.json
    user_uid = data.get('user_uid')
    name = data.get('name')
    type_ = data.get('type')
    
    if not user_uid or not name or not type_:
        return jsonify({'error': 'Faltan datos'}), 400

    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor()
            
            # Get User ID
            if str(user_uid).isdigit():
                 cursor.execute("SELECT id FROM users WHERE id = %s", (user_uid,))
            else:
                 cursor.execute("SELECT id FROM users WHERE firebase_uid = %s", (user_uid,))
            user = cursor.fetchone()
            
            if user:
                cursor.execute("INSERT INTO categories (user_id, name, type) VALUES (%s, %s, %s)", (user[0], name, type_))
                conn.commit()
                new_id = cursor.lastrowid
                cursor.close()
                conn.close()
                return jsonify({'message': 'Categoría creada', 'id': new_id}), 201
            else:
                return jsonify({'error': 'Usuario no encontrado'}), 404
        except Error as e:
            return jsonify({'error': str(e)}), 500
    return jsonify({'error': 'Error de conexión a BD'}), 500

@app.route('/api/categories/<int:id>', methods=['DELETE'])
def delete_category(id):
    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor()
            # Only allow deleting custom categories (where user_id is not null)
            cursor.execute("DELETE FROM categories WHERE id = %s AND user_id IS NOT NULL", (id,))
            if cursor.rowcount > 0:
                conn.commit()
                msg = 'Categoría eliminada'
            else:
                msg = 'No se pudo eliminar (¿Es una categoría del sistema?)'
            
            cursor.close()
            conn.close()
            return jsonify({'message': msg})
        except Error as e:
            return jsonify({'error': str(e)}), 500
    return jsonify({'error': 'Error de conexión'}), 500

# --- BUDGETS ENDPOINTS ---

@app.route('/api/budgets', methods=['GET'])
def get_budgets():
    user_uid = request.args.get('user_uid')
    month = request.args.get('month') # YYYY-MM
    
    if not user_uid or not month:
        return jsonify({'error': 'Faltan datos'}), 400

    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor(dictionary=True)
            
            if str(user_uid).isdigit():
                 cursor.execute("SELECT id FROM users WHERE id = %s", (user_uid,))
            else:
                 cursor.execute("SELECT id FROM users WHERE firebase_uid = %s", (user_uid,))
            user = cursor.fetchone()
            
            if user:
                query = """
                    SELECT b.*, c.name as category_name 
                    FROM budgets b
                    JOIN categories c ON b.category_id = c.id
                    WHERE b.user_id = %s AND b.month = %s
                """
                cursor.execute(query, (user['id'], month))
                budgets = cursor.fetchall()
                
                for b in budgets:
                    b['amount'] = float(b['amount'])
                    
                cursor.close()
                conn.close()
                return jsonify(budgets)
            else:
                return jsonify([])
        except Error as e:
            return jsonify({'error': str(e)}), 500
    return jsonify({'error': 'Error de conexión a BD'}), 500

@app.route('/api/budgets', methods=['POST'])
def set_budget():
    data = request.json
    user_uid = data.get('user_uid')
    category_id = data.get('category_id')
    amount = data.get('amount')
    month = data.get('month')
    
    if not user_uid or not category_id or not amount or not month:
        return jsonify({'error': 'Faltan datos'}), 400

    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor()
            
            if str(user_uid).isdigit():
                 cursor.execute("SELECT id FROM users WHERE id = %s", (user_uid,))
            else:
                 cursor.execute("SELECT id FROM users WHERE firebase_uid = %s", (user_uid,))
            user = cursor.fetchone()
            
            if user:
                # Upsert (Insert or Update)
                query = """
                    INSERT INTO budgets (user_id, category_id, amount, month)
                    VALUES (%s, %s, %s, %s)
                    ON DUPLICATE KEY UPDATE amount = %s
                """
                cursor.execute(query, (user[0], category_id, amount, month, amount))
                conn.commit()
                cursor.close()
                conn.close()
                return jsonify({'message': 'Presupuesto guardado'}), 201
            else:
                return jsonify({'error': 'Usuario no encontrado'}), 404
        except Error as e:
            return jsonify({'error': str(e)}), 500
    return jsonify({'error': 'Error de conexión a BD'}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)