<?php
// Get the country code from the query parameter
$countryCode = $_GET['countryCode'];

// Initialize the Restcountries API URL for the given country code
$apiUrl = "https://restcountries.com/v3.1/alpha/" . strtoupper($countryCode);

// Initialize cURL
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, 1);

// Execute cURL and store the response
$response = curl_exec($ch);

// Check if there was an error with the cURL request
if(curl_errno($ch)) {
    die(json_encode(["success" => false, "message" => "cURL Error: " . curl_error($ch)]));
}

// Close the cURL session
curl_close($ch);

// Decode the JSON response from Restcountries
$data = json_decode($response, true);

// Check if we received data
if (isset($data[0])) {
    $countryData = $data[0];

    // Prepare the data to return as JSON
    $responseData = [
        "success" => true,
        "data" => [
            "countryName" => $countryData['name']['common'],
            "capital" => $countryData['capital'][0] ?? 'N/A',
            "lat" => $countryData['latlng'][0] ?? 'Unknown Latitude',
            "lng" => $countryData['latlng'][1] ?? 'Unknown Longitude',
            "areaInSqKm" => $countryData['area'] ?? 'Unknown Area',
            "region" => $countryData['region'] ?? 'Unknown Region',
            "subregion" => $countryData['subregion'] ?? 'Unknown Subregion',
            "timezone" => $countryData['timezones'][0] ?? 'Unknown Timezone'
        ]
    ];
} else {
    $responseData = [
        "success" => false,
        "message" => "Country not found"
    ];
}

// Set the Content-Type header to application/json
header('Content-Type: application/json');

// Return the JSON response
echo json_encode($responseData);
?>
