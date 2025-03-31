<?php
// Set the content type to JSON
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

// Fetch countries from REST Countries API
$apiUrl = 'https://restcountries.com/v3.1/all'; // REST Countries API URL
$response = file_get_contents($apiUrl); // Get the response from the API

// Check if the response is valid
if ($response === FALSE) {
    echo json_encode(['error' => 'Failed to fetch countries from API.']);
    exit;
}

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