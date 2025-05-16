<?php
header('Content-Type: application/json');

include("config.php");

$conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname);

if ($conn->connect_error) {
    echo json_encode(["status" => ["code" => "300", "description" => "Database connection failed"]]);
    exit;
}

$id = $_POST['id'];

// Use prepared statement to prevent SQL injection
$stmt = $conn->prepare("DELETE FROM personnel WHERE id = ?");
$stmt->bind_param("i", $id);

if ($stmt->execute()) {
    echo json_encode(["status" => ["code" => "200", "description" => "Delete successful"]]);
} else {
    echo json_encode(["status" => ["code" => "400", "description" => "Query failed or record cannot be deleted"]]);
}

$stmt->close();
$conn->close();
?>
