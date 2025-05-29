<?php
include("config.php");
header('Content-Type: application/json; charset=UTF-8');

// 1) Connect
$conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);
if ($conn->connect_error) {
  echo json_encode([
    "status" => [
      "code" => "300",
      "description" => "DB error: " . $conn->connect_error
    ],
    "data" => []
  ]);
  exit;
}

// 2) Grab & sanitize
$id = intval($_POST['id']);

// 3) Query: get the location name and count how many departments point to it
$sql = "
  SELECT
    l.name AS locationName,
    COUNT(d.id) AS departmentCount
  FROM location l
  LEFT JOIN department d
    ON d.locationID = l.id
  WHERE l.id = ?
  GROUP BY l.name
";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $id);
$stmt->execute();
$result = $stmt->get_result();
$row = $result->fetch_assoc();

// 4) Return JSON
echo json_encode([
  "status" => [
    "code" => "200",
    "description" => "ok"
  ],
  "data" => [$row]
]);
