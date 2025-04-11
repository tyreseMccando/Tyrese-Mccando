<?php
// Production-ready PHP code to fetch and display countries data in JSON format

// Set the content type and CORS header
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

// Increase resources if necessary
ini_set('memory_limit', '256M');
set_time_limit(60);

// Disable error display for production environments
ini_set('display_errors', 0);
error_reporting(E_ALL);

// Define the API URL to fetch data from
$apiUrl = 'https://restcountries.com/v3.1/all';

// Initialize cURL session
$ch = curl_init();
if ($ch === false) {
    http_response_code(500);
    error_log('cURL initialization failed.');
    echo json_encode(['error' => 'Internal server error']);
    exit;
}

curl_setopt($ch, CURLOPT_URL, $apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 60); // Timeout in seconds
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_ENCODING, "");

// Depending on the API and networking conditions, you may force HTTP/1.0 to avoid chunked encoding issues.
// If the API supports HTTP/1.1 reliably, you can remove this line.
curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_0);

// Enable SSL certificate verification
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 2);

// Optional: If your environment lacks an up-to-date CA bundle, specify the path to a valid cacert.pem file
// curl_setopt($ch, CURLOPT_CAINFO, '/path/to/cacert.pem');

$response = curl_exec($ch);

if ($response === false) {
    $errorMsg = curl_error($ch);
    curl_close($ch);
    http_response_code(500);
    error_log('cURL Error: ' . $errorMsg);
    echo json_encode(['error' => 'Failed to fetch data from API.']);
    exit;
}
curl_close($ch);

// Decode the JSON response
$countries = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
    error_log('JSON Decode Error: ' . json_last_error_msg());
    echo json_encode(['error' => 'Received invalid JSON from API.']);
    exit;
}

// Prepare the filtered data
$countryData = [];
foreach ($countries as $country) {
    $countryData[] = [
        'name'         => $country['name']['common'] ?? 'Unknown',
        'code'         => $country['cca2'] ?? null,
        'lat'          => isset($country['latlng'][0]) ? $country['latlng'][0] : null,
        'lon'          => isset($country['latlng'][1]) ? $country['latlng'][1] : null,
        'currencyCode' => isset($country['currencies']) ? key($country['currencies']) : 'USD'
    ];
}

// Return the country data as JSON
echo json_encode($countryData);
?>