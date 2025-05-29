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

// Fetch all locations, explicitly sorted alphabetically by name
$query = "
  SELECT
    id,
    name
  FROM
    location
  ORDER BY
    name ASC
";

$result = $conn->query($query);

if (!$result) {
    echo json_encode([
        "status" => ["code" => "400", "description" => "Query failed"],
        "data" => []
    ]);
    exit;
}

$data = [];
while ($row = $result->fetch_assoc()) {
    $data[] = $row;
}

echo json_encode([
    "status" => ["code" => "200", "description" => "Success"],
    "data" => $data
]);

$conn->close();
?>