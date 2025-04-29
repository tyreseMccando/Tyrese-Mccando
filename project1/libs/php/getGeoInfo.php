<?php
header('Content-Type: application/json');

// Input Validation: Ensure countryCode parameter exists and is valid (ISO 3166-1 alpha-2 or alpha-3)
if (!isset($_GET['countryCode']) || !preg_match('/^[A-Za-z]{2,3}$/', $_GET['countryCode'])) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Invalid or missing countryCode parameter. Expecting 2 or 3 letter code.'
    ]);
    exit();
}
// Sanitize and normalize
$countryCode = strtoupper(trim($_GET['countryCode']));

// Build API URL
$apiUrl = "https://restcountries.com/v3.1/alpha/{$countryCode}";

// Initialize cURL for network request
$ch = curl_init($apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);

// Execute request
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

// Handle network/cURL errors
if (curl_errno($ch)) {
    $errorMsg = curl_error($ch);
    curl_close($ch);
    http_response_code(502);
    echo json_encode([
        'success' => false,
        'error'   => "Network error: {$errorMsg}"
    ]);
    exit();
}

curl_close($ch);

// HTTP Status Check
if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo json_encode([
        'success' => false,
        'error'   => "RestCountries API returned HTTP status {$httpCode}."
    ]);
    exit();
}

// Decode JSON and verify
$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error'   => 'JSON decode error: ' . json_last_error_msg()
    ]);
    exit();
}

// Check data structure
if (!isset($data[0]) || !is_array($data[0])) {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'error'   => 'Country not found.'
    ]);
    exit();
}

$countryData = $data[0];

// Build response payload
$responseData = [
    'success' => true,
    'data'    => [
        'countryName' => $countryData['name']['common'] ?? 'Unknown',
        'capital'     => $countryData['capital'][0] ?? 'N/A',
        'lat'         => $countryData['latlng'][0] ?? 'Unknown Latitude',
        'lng'         => $countryData['latlng'][1] ?? 'Unknown Longitude',
        'areaInSqKm'  => $countryData['area'] ?? 'Unknown Area',
        'region'      => $countryData['region'] ?? 'Unknown Region',
        'subregion'   => $countryData['subregion'] ?? 'Unknown Subregion',
        'timezone'    => $countryData['timezones'][0] ?? 'Unknown Timezone'
    ]
];

// Return JSON response
http_response_code(200);
echo json_encode($responseData);
exit();
?>