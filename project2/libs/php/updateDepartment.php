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
$locationID = $_POST['locationID'];

// Use a prepared statement to prevent SQL injection
$stmt = $conn->prepare("UPDATE department SET name = ?, locationID = ? WHERE id = ?");
$stmt->bind_param("sii", $name, $locationID, $id);

if ($stmt->execute()) {
    echo json_encode([
        "status" => ["code" => "200", "description" => "Department updated successfully"]
    ]);
} else {
    echo json_encode([
        "status" => ["code" => "400", "description" => "Query failed"]
    ]);
}

$stmt->close();
$conn->close();
?>
