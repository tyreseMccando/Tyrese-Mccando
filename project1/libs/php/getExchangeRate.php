<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

require_once "config.php";

// Check for required parameter
if (!isset($_GET['currency'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Missing currency parameter.'
    ]);
    exit;
}

// Sanitize currency code (ISO 4217)
$currency = strtoupper(trim($_GET['currency']));

// Optional: validate format (3 letters)
if (!preg_match('/^[A-Z]{3}$/', $currency)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Invalid currency code format.'
    ]);
    exit;
}

// Exchange rate API endpoint
$url = "https://api.exchangerate-api.com/v4/latest/USD";

// Initialize cURL
$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);

// Execute request
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

// Handle network errors
if (curl_errno($ch)) {
    $err = curl_error($ch);
    curl_close($ch);

    http_response_code(502);
    echo json_encode([
        'success' => false,
        'error'   => 'Network error: ' . $err
    ]);
    exit;
}
curl_close($ch);

// HTTP status check
if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo json_encode([
        'success' => false,
        'error'   => "Exchange rate API returned HTTP status {$httpCode}."
    ]);
    exit;
}

// Decode JSON and check
$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error'   => 'JSON decode error: ' . json_last_error_msg()
    ]);
    exit;
}

// Return rate if available
if (isset($data['rates'][$currency])) {
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'rate'    => $data['rates'][$currency]
    ]);
} else {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'error'   => "Exchange rate for '{$currency}' not found."
    ]);
}
exit;
?>