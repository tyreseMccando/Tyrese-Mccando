<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

// Validate input: country parameter (ISO 3166-1 alpha-2)
if (!isset($_GET['country']) || !preg_match('/^[A-Za-z]{2}$/', $_GET['country'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid or missing country parameter. Expecting ISO 3166-1 alpha-2 code.']);
    exit;
}
$country = strtoupper(trim($_GET['country']));

$apiUsername    = 'tyresejm03';
$featureClasses = ['P','L','H','S','A'];
$pois           = [];

foreach ($featureClasses as $fclass) {
    $url = "http://api.geonames.org/searchJSON?country={$country}&maxRows=20&featureClass={$fclass}&username={$apiUsername}";

    // Initialize cURL
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
    curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);

    // Execute request
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

    // Handle network errors
    if (curl_errno($ch)) {
        $err = curl_error($ch);
        curl_close($ch);
        http_response_code(502);
        echo json_encode(['error' => "Network error fetching POIs for class {$fclass}: {$err}"]);
        exit;
    }

    curl_close($ch);

    // HTTP status check
    if ($httpCode !== 200) {
        http_response_code($httpCode);
        echo json_encode(['error' => "GeoNames API returned HTTP status {$httpCode} for class {$fclass}."]);
        exit;
    }

    // Decode JSON
    $data = json_decode($response, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        http_response_code(500);
        echo json_encode(['error' => 'JSON decode error: ' . json_last_error_msg()]);
        exit;
    }

    // Collect POIs
    if (!empty($data['geonames']) && is_array($data['geonames'])) {
        foreach ($data['geonames'] as $place) {
            if (isset($place['lat'], $place['lng'], $place['name'], $place['fcl'])) {
                $pois[] = [
                    'name'      => $place['name'],
                    'lat'       => $place['lat'],
                    'lon'       => $place['lng'],
                    'wikipedia' => isset($place['wikipediaUrl']) ? 'https://' . $place['wikipediaUrl'] : '',
                    'fcl'       => $place['fcl'],
                    'fcode'     => $place['fcode'] ?? '',
                    'type'      => categorizePOI($place['fcl'], $place['fcode'] ?? '')
                ];
            }
        }
    }
}

// Return unique POIs
http_response_code(200);
echo json_encode(array_values($pois));
exit;

// Categorization helper
function categorizePOI($fcl, $fcode) {
    if ($fcode === 'AIRP') {
        return 'airport';
    }
    switch ($fcl) {
        case 'P': return 'city';
        case 'L': return 'landmark';
        case 'H': return 'mountain';
        case 'S': return 'river';
        default:  return 'default';
    }
}
?>