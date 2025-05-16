<?php
header('Content-Type: application/json');

include("config.php");

$conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname);

if ($conn->connect_error) {
    echo json_encode([
        "status" => ["code" => "300", "description" => "Database connection failed"],
        "data" => []
    ]);
    exit;
}

$id = $_POST['id'];

$stmt = $conn->prepare("SELECT id, name FROM location WHERE id = ?");
$stmt->bind_param("i", $id);

if (!$stmt->execute()) {
    echo json_encode([
        "status" => ["code" => "400", "description" => "Query failed"],
        "data" => []
    ]);
    exit;
}

$result = $stmt->get_result();
$data = [];

while ($row = $result->fetch_assoc()) {
    $data[] = $row;
}

echo json_encode([
    "status" => ["code" => "200", "description" => "Success"],
    "data" => $data
]);

$stmt->close();
$conn->close();
?>
