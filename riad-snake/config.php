<?php
$host = 'localhost';
$db   = 'snake';
$user = 'root';           // поменяй, если у тебя другой пользователь
$pass = '';               // пароль от MySQL (обычно пустой в XAMPP)

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    die(json_encode(['error' => 'Ошибка подключения к базе']));
}
?>