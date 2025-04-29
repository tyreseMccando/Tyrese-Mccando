<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

require_once "config.php";

// Check if required parameters exist
if (!isset($_GET['lat']) || !isset($_GET['lon'])) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Missing latitude or longitude"]);
    exit;
}

$lat = $_GET['lat'];
$lon = $_GET['lon'];

// OpenWeather API endpoint
$url = "https://api.openweathermap.org/data/2.5/weather?lat={$lat}&lon={$lon}&units=metric&appid=" . WEATHER_API_KEY;

// Initialize cURL
$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);

// Execute the request
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

// Handle network errors
if (curl_errno($ch)) {
    $err = curl_error($ch);
    curl_close($ch);
    http_response_code(502);
    echo json_encode([
        "success" => false,
        "error"   => "Network error: {$err}"
    ]);
    exit;
}

curl_close($ch);

// HTTP status check
if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo json_encode([
        "success" => false,
        "error"   => "OpenWeather API returned HTTP status {$httpCode}."
    ]);
    exit;
}

// Decode the JSON response
$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error"   => 'JSON decode error: ' . json_last_error_msg()
    ]);
    exit;
}

// Debug: Log raw API response for debugging
file_put_contents('weather_debug_log.txt', print_r($data, true), FILE_APPEND);

// Validate response and check if weather and temperature data exists
if (isset($data["weather"][0]["description"]) && isset($data["main"]["temp"])) {
    http_response_code(200);
    echo json_encode([
        "success" => true,
        "weather" => $data["weather"][0]["description"],
        "temp"    => $data["main"]["temp"]
    ]);
} else {
    http_response_code(502);
    echo json_encode([
        "success" => false,
        "error"   => "Failed to fetch weather data",
        "response" => $data
    ]);
}
exit;
?>