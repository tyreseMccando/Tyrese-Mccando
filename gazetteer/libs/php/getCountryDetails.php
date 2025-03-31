<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

// Include configuration for API keys
include('config.php');

// Get the country code from the GET request
$countryCode = $_GET['countryCode'];

// URL for the RestCountries API request
$url = "https://restcountries.com/v3.1/alpha/{$countryCode}";

// Send the request to RestCountries API and get the response
$response = file_get_contents($url);
if ($response === FALSE) {
    echo json_encode(['error' => 'Unable to fetch country data.']);
    exit();
}

// Decode the response
$data = json_decode($response, true);

// Check if the data is available
if (isset($data[0])) {
    $country = $data[0];
    
    // Get the flag URL in PNG format
    $flag = $country['flags']['png'];
    
    // Get other country details
    $capital = isset($country['capital']) ? $country['capital'][0] : "Not available";
    $population = isset($country['population']) ? $country['population'] : "Not available";
    $currency = isset($country['currencies']) ? implode(', ', array_map(function($currency) {
        return $currency['name'];
    }, $country['currencies'])) : "Not available";

    // Return the country details as JSON
    echo json_encode([
        'flag' => $flag,
        'capital' => $capital,
        'population' => $population,
        'currency' => $currency
    ]);
} else {
    echo json_encode(['error' => 'Unable to fetch country details.']);
}

?>
