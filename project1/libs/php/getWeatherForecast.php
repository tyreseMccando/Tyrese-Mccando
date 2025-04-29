<?php
// libs/php/getWeatherForecast.php
header('Content-Type: application/json');

// 1) Validate inputs
if (!isset($_GET['lat'], $_GET['lon'])) {
    echo json_encode([
        "success" => false,
        "error"   => "Missing latitude or longitude"
    ]);
    exit;
}

$lat = urlencode($_GET['lat']);
$lon = urlencode($_GET['lon']);

// 2) WeatherAPI.com key (inlined here)
$key = "b19589c82e284095a9f135518252204";

// 3) Build URL – this will return current + 3‑day forecast
$url = "https://api.weatherapi.com/v1/forecast.json"
     . "?key={$key}"
     . "&q={$lat},{$lon}"
     . "&days=3"
     . "&aqi=no&alerts=no";

// 4) Fetch via cURL
$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);
$raw = curl_exec($ch);

if ($raw === false) {
    $err = curl_error($ch);
    curl_close($ch);
    echo json_encode([
        "success" => false,
        "error"   => "cURL error: {$err}"
    ]);
    exit;
}

$http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($http !== 200) {
    echo json_encode([
        "success" => false,
        "error"   => "API returned HTTP {$http}"
    ]);
    exit;
}

// 5) Decode and extract
$data = json_decode($raw, true);
if (empty($data['forecast']['forecastday']) || count($data['forecast']['forecastday']) < 3) {
    echo json_encode([
        "success" => false,
        "error"   => "Incomplete forecast data"
    ]);
    exit;
}

$output = ["success" => true, "days" => []];

foreach ($data['forecast']['forecastday'] as $day) {
    $output['days'][] = [
        "date"        => $day['date'],                     // "2025-04-22"
        "icon"        => $day['day']['condition']['icon'], // "//cdn.weatherapi.com/…"
        "text"        => $day['day']['condition']['text'], // "Light rain"
        "max_temp"    => $day['day']['maxtemp_c'],         // float
        "min_temp"    => $day['day']['mintemp_c']          // float
    ];
}

echo json_encode($output);
