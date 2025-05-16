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

// First, check if any departments are linked to this location
$check = $conn->prepare("SELECT COUNT(*) AS count FROM department WHERE locationID = ?");
$check->bind_param("i", $id);
$check->execute();
$checkResult = $check->get_result()->fetch_assoc();

if ($checkResult['count'] > 0) {
    echo json_encode([
        "status" => ["code" => "403", "description" => "Cannot delete location with assigned departments"]
    ]);
    exit;
}

// If no dependencies, delete
$stmt = $conn->prepare("DELETE FROM location WHERE id = ?");
$stmt->bind_param("i", $id);

if ($stmt->execute()) {
    echo json_encode([
        "status" => ["code" => "200", "description" => "Delete successful"]
    ]);
} else {
    echo json_encode([
        "status" => ["code" => "400", "description" => "Query failed"]
    ]);
}

$stmt->close();
$conn->close();
?>
