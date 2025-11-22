<?php
// api/tasks.php
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type");
    exit;
}

function respond($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

if ($method === 'GET') {
    // optional query: ?q=search
    $q = isset($_GET['q']) ? trim($_GET['q']) : '';
    if ($q !== '') {
        $stmt = $pdo->prepare("SELECT * FROM tasks WHERE title LIKE :q OR description LIKE :q ORDER BY FIELD(status,'todo','inprogress','done'), updated_at DESC");
        $stmt->execute([':q' => "%$q%"]);
    } else {
        $stmt = $pdo->query("SELECT * FROM tasks ORDER BY FIELD(status,'todo','inprogress','done'), updated_at DESC");
    }
    $tasks = $stmt->fetchAll();
    respond($tasks);
}

$input = json_decode(file_get_contents('php://input'), true);

if ($method === 'POST') {
    // create task
    $title = trim($input['title'] ?? '');
    if ($title === '') respond(['error' => 'Title required'], 400);

    $description = $input['description'] ?? '';
    $status = in_array($input['status'] ?? 'todo', ['todo','inprogress','done']) ? $input['status'] : 'todo';
    $priority = in_array($input['priority'] ?? 'medium', ['low','medium','high']) ? $input['priority'] : 'medium';
    $due_date = !empty($input['due_date']) ? $input['due_date'] : null;
    $tags = $input['tags'] ?? '';

    $stmt = $pdo->prepare("INSERT INTO tasks (title,description,status,priority,due_date,tags) VALUES (:title,:description,:status,:priority,:due_date,:tags)");
    $stmt->execute([
        ':title'=>$title,
        ':description'=>$description,
        ':status'=>$status,
        ':priority'=>$priority,
        ':due_date'=>$due_date,
        ':tags'=>$tags
    ]);
    $id = $pdo->lastInsertId();
    $task = $pdo->query("SELECT * FROM tasks WHERE id = ".(int)$id)->fetch();
    respond($task, 201);
}

if ($method === 'PUT') {
    // update: require id
    $id = intval($input['id'] ?? 0);
    if ($id <= 0) respond(['error'=>'Invalid id'],400);

    // allowed fields
    $fields = [];
    $params = [];
    foreach (['title','description','status','priority','due_date','tags'] as $f) {
        if (isset($input[$f])) {
            $fields[] = "$f = :$f";
            $params[":$f"] = $input[$f];
        }
    }
    if (empty($fields)) respond(['error'=>'No fields to update'],400);

    $params[':id'] = $id;
    $sql = "UPDATE tasks SET ".implode(", ", $fields)." WHERE id = :id";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $task = $pdo->query("SELECT * FROM tasks WHERE id = ".(int)$id)->fetch();
    respond($task);
}

if ($method === 'DELETE') {
    // expect JSON body with id
    $id = intval($input['id'] ?? 0);
    if ($id <= 0) respond(['error'=>'Invalid id'],400);
    $stmt = $pdo->prepare("DELETE FROM tasks WHERE id = :id");
    $stmt->execute([':id'=>$id]);
    respond(['success'=>true]);
}

respond(['error'=>'Method not supported'], 405);