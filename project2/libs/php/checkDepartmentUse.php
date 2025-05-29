<?php
include("config.php");
header('Content-Type: application/json; charset=UTF-8');

$conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname, $cd_port, $cd_socket);

if ($conn->connect_error) {
  echo json_encode(["status"=>["code"=>"300","description"=>"DB error"],"data"=>[]]);
  exit;
}

$id = intval($_POST['id']);
$sql = "
  SELECT
    d.name AS departmentName,
    COUNT(p.id) AS personnelCount
  FROM department d
  LEFT JOIN personnel p ON p.departmentID = d.id
  WHERE d.id = ?
";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i",$id);
$stmt->execute();
$result = $stmt->get_result();
$row = $result->fetch_assoc();

echo json_encode([
  "status"=>["code"=>"200","description"=>"ok"],
  "data"=>[$row]
]);
?>
