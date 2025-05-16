<?php
header('Content-Type: application/json');

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

include("config.php");

$conn = new mysqli($cd_host, $cd_user, $cd_password, $cd_dbname);

if ($conn->connect_error) {
    echo json_encode(["status" => ["code" => "300", "description" => "Database connection failed"]]);
    exit;
}

$id = $_POST['id'];
$firstName = $_POST['firstName'];
$lastName = $_POST['lastName'];
$jobTitle = $_POST['jobTitle'];
$email = $_POST['email'];
$departmentID = $_POST['departmentID'];

// Use prepared statement to prevent SQL injection
$stmt = $conn->prepare("UPDATE personnel SET firstName = ?, lastName = ?, jobTitle = ?, email = ?, departmentID = ? WHERE id = ?");
$stmt->bind_param("ssssii", $firstName, $lastName, $jobTitle, $email, $departmentID, $id);

if ($stmt->execute()) {
    echo json_encode(["status" => ["code" => "200", "description" => "Success"]]);
} else {
    echo json_encode(["status" => ["code" => "400", "description" => "Query failed"]]);
}

$stmt->close();
$conn->close();
?>
