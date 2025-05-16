<?php
header('Content-Type: application/json');

include("config.php");

$conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname);

if ($conn->connect_error) {
    echo json_encode([
        "status" => ["code" => "300", "description" => "Database connection failed"]
    ]);
    exit;
}

$id = $_POST['id'];
$name = $_POST['name'];

$stmt = $conn->prepare("UPDATE location SET name = ? WHERE id = ?");
$stmt->bind_param("si", $name, $id);

if ($stmt->execute()) {
    echo json_encode([
        "status" => ["code" => "200", "description" => "Update successful"]
    ]);
} else {
    echo json_encode([
        "status" => ["code" => "400", "description" => "Query failed"]
    ]);
}

$stmt->close();
$conn->close();
?>
