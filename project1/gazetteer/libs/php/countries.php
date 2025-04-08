<?php
header('Access-Control-Allow-Origin: *');
header("Content-Type: application/json");

$geoJsonFile = "libs/json/countryBorders.geo.json";

// Check if the file exists
if (!file_exists($geoJsonFile)) {
    echo json_encode(["error" => "GeoJSON file not found: " . realpath($geoJsonFile)]);
    exit;
}

// Load the GeoJSON data
$geoJsonData = file_get_contents($geoJsonFile);
$geoJson = json_decode($geoJsonData, true);

// Check if the GeoJSON data is valid
if (!$geoJson || !isset($geoJson['features'])) {
    echo json_encode(["error" => "Invalid GeoJSON data."]);
    exit;
}

// Prepare the country list
$countryList = [];
foreach ($geoJson['features'] as $feature) {
    $properties = $feature['properties'];
    // Extract ISO2 code and country name
    if (isset($properties['iso_a2']) && isset($properties['name'])) {
        $countryList[] = [
            'iso_a2' => $properties['iso_a2'], // ISO2 code
            'name' => $properties['name']       // Country name
        ];
    }
}

// Return the country list as JSON
echo json_encode($countryList);
?>
