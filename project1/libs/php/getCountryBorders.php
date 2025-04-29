<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

// 1) Load & decode the GeoJSON
$file = __DIR__ . '/../json/countryBorders.geo.json';
$json = file_get_contents($file);
$data = json_decode($json, true);

// 2) If no code param, bail out early
$code = strtoupper(trim($_GET['code'] ?? ''));
if ($code === '') {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "No country code supplied."]);
    exit;
}

// 3) Filter for that A2 code
$matches = array_filter($data['features'], function($f) use ($code) {
    return ($f['properties']['iso_a2'] ?? '') === $code;
});
$matches = array_values($matches);

// 4) Return exactly one Feature or 404
if (count($matches) === 1) {
    echo json_encode($matches[0]);
} else {
    http_response_code(404);
    echo json_encode(["success" => false, "error" => "Country not found."]);
}
?>