<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

// Check if latitude and longitude are provided
if (!isset($_GET['lat']) || !isset($_GET['lon'])) {
    echo json_encode(["success" => false, "error" => "Missing latitude or longitude"]);
    exit;
}

$lat = $_GET['lat'];
$lon = $_GET['lon'];

// Validate coordinates (ensure they are numeric)
if (!is_numeric($lat) || !is_numeric($lon)) {
    echo json_encode(["success" => false, "error" => "Invalid latitude or longitude"]);
    exit;
}

// OpenStreetMap's Nominatim Reverse Geocoding API
$url = "https://nominatim.openstreetmap.org/reverse?format=json&lat=$lat&lon=$lon&zoom=3";

// Initialize cURL
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0');

// Execute request
$response = curl_exec($ch);

// 1) Network error handling
if ($response === false) {
    $errorMsg = curl_error($ch);
    curl_close($ch);
    http_response_code(502);
    echo json_encode(["success" => false, "error" => "Network error: $errorMsg"]);
    exit;
}

// 2) HTTP status check
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo json_encode(["success" => false, "error" => "API returned HTTP status $httpCode"]);
    exit;
}

// 3) Parse and validate JSON response
$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(502);
    $jsonError = json_last_error_msg();
    echo json_encode(["success" => false, "error" => "Invalid JSON response: $jsonError"]);
    exit;
}

// 4) Extract country code
if (isset($data['address']['country_code'])) {
    echo json_encode([
        "success" => true,
        "countryCode" => strtoupper($data['address']['country_code']) // e.g., 'US'
    ]);
} else {
    echo json_encode(["success" => false, "error" => "Could not determine country from coordinates"]);
}
?>