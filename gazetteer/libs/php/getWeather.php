<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

require_once "config.php";

// Check if required parameters exist
if (!isset($_GET['lat']) || !isset($_GET['lon'])) {
    echo json_encode(["success" => false, "error" => "Missing latitude or longitude"]);
    exit;
}

$lat = $_GET['lat'];
$lon = $_GET['lon'];

// OpenWeather API endpoint
$url = "https://api.openweathermap.org/data/2.5/weather?lat=$lat&lon=$lon&units=metric&appid=" . WEATHER_API_KEY;

// Fetch data from OpenWeather
$response = file_get_contents($url);

// Check if the response is valid
if ($response === false) {
    echo json_encode(["success" => false, "error" => "Failed to fetch weather data from OpenWeather API"]);
    exit;
}

// Decode the JSON response
$data = json_decode($response, true);

// Debug: Log raw API response for debugging purposes
file_put_contents('weather_debug_log.txt', print_r($data, true), FILE_APPEND);  // Log to a file

// Validate response and check if weather and temperature data exists
if ($data && isset($data["weather"]) && isset($data["main"]["temp"])) {
    echo json_encode([
        "success" => true,
        "weather" => $data["weather"][0]["description"],
        "temp" => $data["main"]["temp"]
    ]);
} else {
    // Debugging: Return the whole API response for investigation
    echo json_encode([
        "success" => false,
        "error" => "Failed to fetch weather data",
        "response" => $data // Include the response for debugging
    ]);
}
?>