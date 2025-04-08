<?php
// Set the content type to JSON and allow cross-origin requests
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

$apiUrl = 'https://restcountries.com/v3.1/all'; // REST Countries API URL

// Initialize cURL session
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
curl_setopt($ch, CURLOPT_TIMEOUT, 60); // Increased timeout
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true); // Follow redirects
curl_setopt($ch, CURLOPT_ENCODING, ""); // Handle all supported encodings
curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1); // Force HTTP/1.1
// Disable SSL verification for testing (not recommended for production)
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);

$response = curl_exec($ch);

if ($response === FALSE) {
    $error = curl_error($ch);
    curl_close($ch);
    echo json_encode(['error' => 'Failed to fetch countries from API. cURL error: ' . $error]);
    exit;
}
curl_close($ch);

// Decode the JSON response
$countries = json_decode($response, true);

// Prepare the data to return (only necessary fields)
$countryData = [];
foreach ($countries as $country) {
    $countryData[] = [
        'name' => $country['name']['common'],
        'code' => $country['cca2'], // Country code
        'lat' => isset($country['latlng'][0]) ? $country['latlng'][0] : null, // Latitude
        'lon' => isset($country['latlng'][1]) ? $country['latlng'][1] : null, // Longitude
        'currencyCode' => isset($country['currencies']) ? key($country['currencies']) : 'USD' // Default to 'USD' if no currency
    ];
}

// Return the country data as JSON
echo json_encode($countryData);
?>
