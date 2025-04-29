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

// Ensure cURL is available
if (!function_exists('curl_init')) {
    http_response_code(500);
    error_log('cURL extension is not available.');
    echo json_encode(['error' => 'Internal server error']);
    exit;
}

// Initialize cURL session
$ch = curl_init($apiUrl);
if ($ch === false) {
    http_response_code(500);
    error_log('cURL initialization failed.');
    echo json_encode(['error' => 'Internal server error']);
    exit;
}

// Set cURL options
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 60);                // Timeout in seconds
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_ENCODING, '');               // Handle compressed responses
curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_0); // Force HTTP/1.0 if needed
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);        // Verify SSL certificate
curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 2);           // Verify host via certificate

// Execute the request
$response = curl_exec($ch);

// 1. Network error handling
if ($response === false) {
    $errorMsg = curl_error($ch);
    curl_close($ch);
    http_response_code(500);
    error_log('cURL Error: ' . $errorMsg);
    echo json_encode(['error' => 'Failed to fetch data from API.']);
    exit;
}

// 2. HTTP status code check
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
if ($httpCode !== 200) {
    curl_close($ch);
    http_response_code(502);
    error_log('API returned HTTP status ' . $httpCode);
    echo json_encode(['error' => 'API returned HTTP ' . $httpCode]);
    exit;
}

// Close cURL handle
curl_close($ch);

// 3. Decode the JSON response
$countries = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
    error_log('JSON Decode Error: ' . json_last_error_msg());
    echo json_encode(['error' => 'Received invalid JSON from API.']);
    exit;
}

// 4. Prepare the filtered data
$countryData = [];
foreach ($countries as $country) {
    $countryData[] = [
        'name'         => $country['name']['common'] ?? 'Unknown',
        'code'         => $country['cca2']               ?? null,
        'lat'          => $country['latlng'][0]         ?? null,
        'lon'          => $country['latlng'][1]         ?? null,
        'currencyCode' => isset($country['currencies'])
                              ? array_key_first($country['currencies'])
                              : 'USD'
    ];
}

// Return the country data as JSON
echo json_encode($countryData);

?>