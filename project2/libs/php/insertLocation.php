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

$name = $_POST['name'];

$stmt = $conn->prepare("INSERT INTO location (name) VALUES (?)");
$stmt->bind_param("s", $name);

if ($stmt->execute()) {
    echo json_encode([
        "status" => ["code" => "200", "description" => "Insert successful"]
    ]);
} else {
    echo json_encode([
        "status" => ["code" => "400", "description" => "Insert failed"]
    ]);
}

$stmt->close();
$conn->close();
?>
