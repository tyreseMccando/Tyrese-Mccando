<?php
header('Content-Type: application/json');

include("config.php");

$conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname);

if ($conn->connect_error) {
    echo json_encode(["status" => ["code" => "300", "description" => "Database connection failed"]]);
    exit;
}

$firstName = $_POST['firstName'];
$lastName = $_POST['lastName'];
$jobTitle = $_POST['jobTitle'];
$email = $_POST['email'];
$departmentID = $_POST['departmentID'];

$stmt = $conn->prepare("INSERT INTO personnel (firstName, lastName, jobTitle, email, departmentID) VALUES (?, ?, ?, ?, ?)");
$stmt->bind_param("ssssi", $firstName, $lastName, $jobTitle, $email, $departmentID);

if ($stmt->execute()) {
    echo json_encode(["status" => ["code" => "200", "description" => "Insert successful"]]);
} else {
    echo json_encode(["status" => ["code" => "400", "description" => "Insert failed"]]);
}

$stmt->close();
$conn->close();
?>
