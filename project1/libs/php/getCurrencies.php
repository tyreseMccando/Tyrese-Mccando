<?php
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
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

// Handle cURL errors
if (curl_errno($ch)) {
    $err = curl_error($ch);
    curl_close($ch);
    http_response_code(502);
    echo json_encode(['error' => 'cURL error: ' . $err]);
    exit;
}

// Close cURL session
curl_close($ch);

// Check HTTP status code
if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo json_encode(['error' => "REST Countries API returned HTTP status {$httpCode}."]);
    exit;
}

// Decode the JSON response
$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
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
http_response_code(200);
echo json_encode(array_keys($currencies));
exit;
?>