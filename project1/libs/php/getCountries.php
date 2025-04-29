<?php
// libs/php/countries.php

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=UTF-8');

// 1. Load and validate the GeoJSON
$geoJsonFile = __DIR__ . '/../json/countryBorders.geo.json';
if (!is_readable($geoJsonFile)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Country data unavailable.']);
    exit;
}

$raw = file_get_contents($geoJsonFile);
$data = json_decode($raw, true);
if (json_last_error() !== JSON_ERROR_NONE || empty($data['features'])) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Invalid country data format.']);
    exit;
}

// 2. Build list of countries
$countries = [];
foreach ($data['features'] as $feature) {
    $props = $feature['properties'];
    if (!empty($props['iso_a2']) && !empty($props['name'])) {
        $countries[] = [
            'code' => $props['iso_a2'],
            'name' => $props['name']
        ];
    }
}

// 3. Sort alphabetically by name
usort($countries, function($a, $b) {
    return strcmp($a['name'], $b['name']);
});

// 4. Output just the array of {code,name}
echo json_encode([
    'success'   => true,
    'countries' => $countries
]);
?>