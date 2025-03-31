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

// Fetch data from the API
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0'); // Avoid blocking by user agent filters
$response = curl_exec($ch);
curl_close($ch);

// Parse the response
$data = json_decode($response, true);

if (isset($data['address']['country_code'])) {
    echo json_encode([
        "success" => true,
        "countryCode" => strtoupper($data['address']['country_code']) // Convert to uppercase (e.g., 'US' instead of 'us')
    ]);
} else {
    echo json_encode(["success" => false, "error" => "Could not determine country from coordinates"]);
}
?>
