<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

include('config.php');

// Validate countryCode
if (!isset($_GET['countryCode']) || !preg_match('/^[A-Za-z]{2,3}$/', $_GET['countryCode'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid or missing countryCode parameter.']);
    exit();
}

$countryCode = strtoupper($_GET['countryCode']);
$url = "https://restcountries.com/v3.1/alpha/{$countryCode}";

$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if (curl_errno($ch)) {
    http_response_code(502);
    echo json_encode(['error' => 'Error fetching country data: ' . curl_error($ch)]);
    curl_close($ch);
    exit();
}
curl_close($ch);

if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo json_encode(['error' => "RestCountries API returned HTTP status {$httpCode}."]);
    exit();
}

$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE || !isset($data[0])) {
    http_response_code(500);
    echo json_encode(['error' => 'Invalid or missing country data from API.']);
    exit();
}

$country   = $data[0];
$name      = $country['name']['common']    ?? 'Unknown';
$flag      = $country['flags']['png']      ?? '';
$capital   = $country['capital'][0]       ?? 'Not available';
$population= $country['population']       ?? 'Not available';
$region    = $country['region']           ?? 'Not available';
$subregion = $country['subregion']        ?? '';

// Human-readable currency name + ISO code
$currency     = 'Not available';
$currencyCode = null;
if (!empty($country['currencies']) && is_array($country['currencies'])) {
    // currencies is an associative array keyed by ISO code
    $codes        = array_keys($country['currencies']);
    $currencyCode = $codes[0];  
    $names        = array_map(fn($c) => $c['name'] ?? '', $country['currencies']);
    $currency     = implode(', ', array_filter($names));
}

// Centroid coordinates
$lat = $country['latlng'][0] ?? null;
$lon = $country['latlng'][1] ?? null;

// Output everything
echo json_encode([
    'name'         => $name,
    'flag'         => $flag,
    'capital'      => $capital,
    'population'   => $population,
    'currency'     => $currency,
    'currencyCode' => $currencyCode,
    'region'       => $region,
    'subregion'    => $subregion,
    'lat'          => $lat,
    'lon'          => $lon
]);
?>