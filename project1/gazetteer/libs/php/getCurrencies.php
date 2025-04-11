<?php
/*
// getCurrencies.php
$apiUrl = "https://restcountries.com/v3.1/all"; // REST Countries API URL
$response = file_get_contents($apiUrl);
$data = json_decode($response, true);

// Extract all currencies from the countries
$currencies = [];
foreach ($data as $country) {
    if (isset($country['currencies'])) {
        foreach ($country['currencies'] as $currencyCode => $currency) {
            $currencies[$currencyCode] = $currency['name'];  // Storing currency code and name
        }
    }
}

// Send response back to the frontend
echo json_encode(array_keys($currencies));  // Send only the unique currency codes
*/
// Enable error reporting for debugging (disable in production)
ini_set('display_errors', 1);
error_reporting(E_ALL);

// Set the response header to JSON
header('Content-Type: application/json');

// REST Countries API URL
$apiUrl = "https://restcountries.com/v3.1/all";

// Initialize a cURL session
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);

// Allow cURL to handle compressed responses (gzip, deflate, etc.)
curl_setopt($ch, CURLOPT_ENCODING, "");

// Force HTTP/1.1 (sometimes helps avoid transfer issues with HTTP/2)
curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);

// Optionally increase the timeout if needed (in seconds)
curl_setopt($ch, CURLOPT_TIMEOUT, 30);

// Execute the request
$response = curl_exec($ch);
if (curl_errno($ch)) {
    $err = curl_error($ch);
    curl_close($ch);
    echo json_encode(['error' => 'cURL error: ' . $err]);
    exit;
}
curl_close($ch);

// Decode the JSON response
$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    echo json_encode(['error' => 'Error decoding JSON: ' . json_last_error_msg()]);
    exit;
}

// Extract all unique currencies from the country data
$currencies = [];
foreach ($data as $country) {
    if (isset($country['currencies']) && is_array($country['currencies'])) {
        foreach ($country['currencies'] as $currencyCode => $currency) {
            // Use currency code as key to ensure uniqueness
            $currencies[$currencyCode] = $currency['name'] ?? 'Unknown';
        }
    }
}

// Return only the unique currency codes as a JSON array
echo json_encode(array_keys($currencies));
exit;
?>