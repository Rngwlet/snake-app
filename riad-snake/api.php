<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require 'config.php';

$action = $_GET['action'] ?? '';

if ($action === 'get_leaderboard') {
    $stmt = $pdo->query("SELECT id, name, score FROM players ORDER BY score DESC, id ASC");
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    exit;
}

if ($action === 'add_player') {
    $name = trim($_POST['name'] ?? '');
    if (empty($name)) {
        echo json_encode(['success' => false, 'message' => 'Имя не может быть пустым']);
        exit;
    }
    $stmt = $pdo->prepare("INSERT INTO players (name) VALUES (?)");
    try {
        $stmt->execute([$name]);
        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId(), 'name' => $name]);
    } catch(Exception $e) {
        echo json_encode(['success' => false, 'message' => 'Игрок с таким именем уже существует']);
    }
    exit;
}

if ($action === 'update_score') {
    $id = (int)$_POST['id'];
    $score = (int)$_POST['score'];
    
    $stmt = $pdo->prepare("UPDATE players SET score = GREATEST(score, ?) WHERE id = ?");
    $stmt->execute([$score, $id]);
    
    echo json_encode(['success' => true]);
    exit;
}

echo json_encode(['error' => 'Неизвестное действие']);