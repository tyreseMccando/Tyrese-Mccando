<?php
header("Content-Type: application/json");

// Retrieve country code from GET parameter; default to "GB" (United Kingdom) if not set
$country = isset($_GET['query']) ? filter_input(INPUT_GET, 'query', FILTER_SANITIZE_STRING) : 'GB';

// Use the current year as default
$year = date("Y");

// Build the API URL using the Nager.Date Public Holidays API
// e.g., https://date.nager.at/api/v3/PublicHolidays/2025/GB
$holidayApiUrl = "https://date.nager.at/api/v3/PublicHolidays/{$year}/" . urlencode($country);

// Initialize a cURL session
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $holidayApiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); // Disable SSL verification if needed locally
curl_setopt($ch, CURLOPT_USERAGENT, "Project1 Gazetteer/1.0 (http://localhost/project1/gazetteer)");

// Execute the request
$response = curl_exec($ch);

if (curl_errno($ch)) {
    $error_msg = curl_error($ch);
    curl_close($ch);
    echo json_encode(["status" => "error", "message" => "cURL Error: " . $error_msg]);
    exit;
}

curl_close($ch);

// Decode response to verify valid JSON structure
$responseData = json_decode($response, true);

if (is_array($responseData)) {
    // Return a JSON response with a status property and an array of holiday data
    echo json_encode(["status" => "ok", "holidays" => $responseData]);
} else {
    $message = isset($responseData["message"]) ? $responseData["message"] : "Failed to fetch public holidays.";
    echo json_encode(["status" => "error", "message" => $message]);
}
?>
