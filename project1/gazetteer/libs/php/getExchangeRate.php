<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

require_once "config.php";

// Check if required parameters exist
if (!isset($_GET['currency'])) {
    echo json_encode(["success" => false, "error" => "Missing currency", "get_params" => $_GET]);
    exit;
}

$currency = $_GET['currency'];

// Exchange rate API endpoint (replace with actual API URL)
$url = "https://api.exchangerate-api.com/v4/latest/USD";  // API URL

$response = file_get_contents($url);
$data = json_decode($response, true);

// Validate response
if ($data && isset($data["rates"][$currency])) {
    echo json_encode([
        "success" => true,
        "rate" => $data["rates"][$currency]
    ]);
} else {
    echo json_encode(["success" => false, "error" => "Failed to fetch exchange rate for currency: " . $currency]);
}
?>
