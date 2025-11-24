<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// --- CONFIGURACIÓN DB ---
$host = 'localhost';
$db_name = 'u123456789_finance_db'; // CAMBIAR ESTO POR EL NOMBRE REAL EN HOSTINGER
$username = 'u123456789_user';      // CAMBIAR ESTO
$password = 'password_real';        // CAMBIAR ESTO

try {
    $conn = new PDO("mysql:host=$host;dbname=$db_name", $username, $password);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    echo json_encode(["error" => "Connection failed: " . $e->getMessage()]);
    exit();
}

// --- ROUTING ---
$request_uri = $_SERVER['REQUEST_URI'];
$method = $_SERVER['REQUEST_METHOD'];

// Helper para obtener body JSON
function getJsonInput() {
    return json_decode(file_get_contents("php://input"), true);
}

// --- AUTH ---

if (strpos($request_uri, '/api/auth/register') !== false && $method === 'POST') {
    $data = getJsonInput();
    $email = $data['email'] ?? '';
    $password = $data['password'] ?? '';
    $name = $data['name'] ?? '';

    if (!$email || !$password || !$name) {
        http_response_code(400);
        echo json_encode(["error" => "Faltan datos"]);
        exit();
    }

    // Check exists
    $stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        http_response_code(409);
        echo json_encode(["error" => "Email ya registrado"]);
        exit();
    }

    // Create
    // PHP's password_hash is compatible with standard verification
    $hashed = password_hash($password, PASSWORD_DEFAULT);
    $firebase_uid = "user_" . date("YmdHis");

    $stmt = $conn->prepare("INSERT INTO users (email, password_hash, name, firebase_uid) VALUES (?, ?, ?, ?)");
    $stmt->execute([$email, $hashed, $name, $firebase_uid]);
    $id = $conn->lastInsertId();

    http_response_code(201);
    echo json_encode([
        "message" => "Usuario registrado",
        "user" => [
            "id" => (string)$id,
            "name" => $name,
            "email" => $email,
            "uid" => $firebase_uid,
            "createdAt" => date("c")
        ]
    ]);
    exit();
}

if (strpos($request_uri, '/api/auth/login') !== false && $method === 'POST') {
    $data = getJsonInput();
    $email = $data['email'] ?? '';
    $password = $data['password'] ?? '';

    $stmt = $conn->prepare("SELECT id, name, email, password_hash, firebase_uid, created_at FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user && password_verify($password, $user['password_hash'])) {
        echo json_encode([
            "message" => "Login exitoso",
            "user" => [
                "id" => (string)$user['id'],
                "name" => $user['name'],
                "email" => $user['email'],
                "uid" => $user['firebase_uid'],
                "createdAt" => $user['created_at']
            ]
        ]);
    } else {
        http_response_code(401);
        echo json_encode(["error" => "Credenciales inválidas"]);
    }
    exit();
}

// --- HELPER: GET USER ID ---
function getUserId($conn, $uid) {
    if (ctype_digit((string)$uid)) {
        $stmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
    } else {
        $stmt = $conn->prepare("SELECT id FROM users WHERE firebase_uid = ?");
    }
    $stmt->execute([$uid]);
    $res = $stmt->fetch(PDO::FETCH_ASSOC);
    return $res ? $res['id'] : null;
}

// --- TRANSACTIONS ---

if (strpos($request_uri, '/api/transactions') !== false) {
    if ($method === 'GET') {
        $uid = $_GET['user_uid'] ?? '';
        $user_id = getUserId($conn, $uid);
        
        if ($user_id) {
            $stmt = $conn->prepare("SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC, created_at DESC");
            $stmt->execute([$user_id]);
            $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);
            // Cast amount to float
            foreach ($transactions as &$t) {
                $t['amount'] = (float)$t['amount'];
            }
            echo json_encode($transactions);
        } else {
            echo json_encode([]);
        }
        exit();
    }

    if ($method === 'POST') {
        $data = getJsonInput();
        $uid = $data['user_uid'] ?? '';
        $user_id = getUserId($conn, $uid);

        if ($user_id) {
            $stmt = $conn->prepare("INSERT INTO transactions (user_id, amount, description, category, type, date) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([$user_id, $data['amount'], $data['description'], $data['category'], $data['type'], $data['date']]);
            echo json_encode(["message" => "Guardado", "id" => $conn->lastInsertId()]);
        } else {
            http_response_code(404);
            echo json_encode(["error" => "Usuario no encontrado"]);
        }
        exit();
    }

    if ($method === 'DELETE') {
        // Extract ID from URL: /api/transactions/123
        if (preg_match('/\/api\/transactions\/(\d+)/', $request_uri, $matches)) {
            $id = $matches[1];
            $stmt = $conn->prepare("DELETE FROM transactions WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(["message" => "Eliminado"]);
            exit();
        }
    }
}

// --- CATEGORIES ---

if (strpos($request_uri, '/api/categories') !== false) {
    if ($method === 'GET') {
        $uid = $_GET['user_uid'] ?? '';
        $user_id = getUserId($conn, $uid);

        if ($user_id) {
            $stmt = $conn->prepare("SELECT * FROM categories WHERE user_id IS NULL OR user_id = ? ORDER BY type, name");
            $stmt->execute([$user_id]);
            echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        } else {
            echo json_encode([]);
        }
        exit();
    }

    if ($method === 'POST') {
        $data = getJsonInput();
        $uid = $data['user_uid'] ?? '';
        $user_id = getUserId($conn, $uid);

        if ($user_id) {
            $stmt = $conn->prepare("INSERT INTO categories (user_id, name, type) VALUES (?, ?, ?)");
            $stmt->execute([$user_id, $data['name'], $data['type']]);
            echo json_encode(["message" => "Categoría creada", "id" => $conn->lastInsertId()]);
        }
        exit();
    }

    if ($method === 'DELETE') {
        if (preg_match('/\/api\/categories\/(\d+)/', $request_uri, $matches)) {
            $id = $matches[1];
            // Only delete custom categories
            $stmt = $conn->prepare("DELETE FROM categories WHERE id = ? AND user_id IS NOT NULL");
            $stmt->execute([$id]);
            echo json_encode(["message" => "Eliminado"]);
            exit();
        }
    }
}

// --- BUDGETS ---

if (strpos($request_uri, '/api/budgets') !== false) {
    if ($method === 'GET') {
        $uid = $_GET['user_uid'] ?? '';
        $month = $_GET['month'] ?? '';
        $user_id = getUserId($conn, $uid);

        if ($user_id) {
            $sql = "SELECT b.*, c.name as category_name 
                    FROM budgets b
                    JOIN categories c ON b.category_id = c.id
                    WHERE b.user_id = ? AND b.month = ?";
            $stmt = $conn->prepare($sql);
            $stmt->execute([$user_id, $month]);
            $budgets = $stmt->fetchAll(PDO::FETCH_ASSOC);
             foreach ($budgets as &$b) {
                $b['amount'] = (float)$b['amount'];
            }
            echo json_encode($budgets);
        } else {
            echo json_encode([]);
        }
        exit();
    }

    if ($method === 'POST') {
        $data = getJsonInput();
        $uid = $data['user_uid'] ?? '';
        $user_id = getUserId($conn, $uid);

        if ($user_id) {
            // Upsert
            $sql = "INSERT INTO budgets (user_id, category_id, amount, month) VALUES (?, ?, ?, ?)
                    ON DUPLICATE KEY UPDATE amount = VALUES(amount)";
            $stmt = $conn->prepare($sql);
            $stmt->execute([$user_id, $data['category_id'], $data['amount'], $data['month']]);
            echo json_encode(["message" => "Presupuesto guardado"]);
        }
        exit();
    }
}

http_response_code(404);
echo json_encode(["error" => "Endpoint not found"]);
?>
