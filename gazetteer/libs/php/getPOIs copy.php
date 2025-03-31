<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

if (!isset($_GET['lat']) || !isset($_GET['lon'])) {
    echo json_encode(['error' => 'Latitude and longitude are required']);
    exit;
}

$lat = $_GET['lat'];
$lon = $_GET['lon'];
$apiUsername = 'tyresejm03'; 

$url = "http://api.geonames.org/findNearbyWikipediaJSON?lat=$lat&lng=$lon&username=$apiUsername";

$response = file_get_contents($url);

if ($response === FALSE) {
    echo json_encode(['error' => 'Failed to fetch POIs']);
    exit;
}

$data = json_decode($response, true);

$pois = [];

if (isset($data['geonames'])) {
    foreach ($data['geonames'] as $place) {
        $pois[] = [
            'name' => $place['title'],
            'lat' => $place['lat'],
            'lon' => $place['lng'],
            'wikipedia' => isset($place['wikipediaUrl']) ? 'https://' . $place['wikipediaUrl'] : '',
            'type' => categorizePOI($place['feature'])
        ];
    }
}

echo json_encode($pois);

// Function to categorize POIs
function categorizePOI($feature) {
    $feature = strtolower($feature);
    if (strpos($feature, 'city') !== false || strpos($feature, 'town') !== false) return 'city';
    if (strpos($feature, 'mountain') !== false || strpos($feature, 'hill') !== false) return 'mountain';
    if (strpos($feature, 'landmark') !== false || strpos($feature, 'monument') !== false) return 'landmark';
    if (strpos($feature, 'airport') !== false) return 'airport';
    if (strpos($feature, 'park') !== false || strpos($feature, 'forest') !== false) return 'park';
    return 'default';
}
?>
