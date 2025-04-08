<?php
require_once "config.php"; // Include configuration file

header('Content-Type: application/json');

// Check if lat and lon parameters are set
if (!isset($_GET['lat']) || !isset($_GET['lon'])) {
    echo json_encode(["success" => false, "error" => "Missing latitude or longitude"]);
    exit;
}

$lat = $_GET['lat'];
$lon = $_GET['lon'];
$apiKey = WEATHER_API_KEY; // Fetch API key from config.php
$apiUrl = "https://api.openweathermap.org/data/2.5/forecast?lat=$lat&lon=$lon&units=metric&appid=$apiKey";

// Fetch weather data from OpenWeatherMap
$response = file_get_contents($apiUrl);

if ($response === FALSE) {
    echo json_encode(["success" => false, "error" => "Failed to fetch weather data"]);
    exit;
}

$data = json_decode($response, true);

if (!isset($data['list'])) {
    echo json_encode(["success" => false, "error" => "Invalid response from API"]);
    exit;
}

// Extracting required forecast intervals
$forecast1h = $data['list'][0] ?? null;   // 1 hour ahead
$forecast3h = $data['list'][2] ?? null;   // 3 hours ahead
$forecast12h = $data['list'][4] ?? null;  // ~12 hours ahead (approximated)
$forecast24h = $data['list'][8] ?? null;  // ~24 hours ahead

if (!$forecast1h || !$forecast3h || !$forecast12h || !$forecast24h) {
    echo json_encode(["success" => false, "error" => "Incomplete weather data received"]);
    exit;
}

$result = [
    "success" => true,
    "forecasts" => [
        "1h" => ["description" => $forecast1h["weather"][0]["description"], "temp" => $forecast1h["main"]["temp"]],
        "3h" => ["description" => $forecast3h["weather"][0]["description"], "temp" => $forecast3h["main"]["temp"]],
        "12h" => ["description" => $forecast12h["weather"][0]["description"], "temp" => $forecast12h["main"]["temp"]],
        "24h" => ["description" => $forecast24h["weather"][0]["description"], "temp" => $forecast24h["main"]["temp"]]
    ]
];

echo json_encode($result);
?>
