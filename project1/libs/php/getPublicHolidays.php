<?php
header('Content-Type: application/json');

// Retrieve country code from GET parameter; default to "GB" if not set
$country = filter_input(INPUT_GET, 'query', FILTER_SANITIZE_STRING) ?: 'GB';

// Use the current year as default
$year = date('Y');

// Build the Public Holidays API URL
$holidayApiUrl = "https://date.nager.at/api/v3/PublicHolidays/{$year}/" . urlencode($country);

// Initialize cURL
$ch = curl_init($holidayApiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
// Optionally disable SSL peer verification locally; remove in production
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);
curl_setopt($ch, CURLOPT_USERAGENT, 'Project1 Gazetteer/1.0');

// Execute the request
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

// Handle network errors
if (curl_errno($ch)) {
    $err = curl_error($ch);
    curl_close($ch);
    http_response_code(502);
    echo json_encode([
        'status'  => 'error',
        'message' => "Network error: {$err}"
    ]);
    exit;
}

curl_close($ch);

// HTTP status check
if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo json_encode([
        'status'  => 'error',
        'message' => "Public Holidays API returned HTTP status {$httpCode}."
    ]);
    exit;
}

// Decode JSON and verify
$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
    echo json_encode([
        'status'  => 'error',
        'message' => 'JSON decode error: ' . json_last_error_msg()
    ]);
    exit;
}

// Success: return holidays
http_response_code(200);
echo json_encode([
    'status'   => 'ok',
    'holidays' => $data
]);
exit;
?>