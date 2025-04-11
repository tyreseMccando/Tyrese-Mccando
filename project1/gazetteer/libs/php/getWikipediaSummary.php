<?php
header('Content-Type: application/json');

if (!isset($_GET['query']) || empty($_GET['query'])) {
    echo json_encode([
        "success" => false,
        "error" => "No query provided."
    ]);
    exit;
}

$query = urlencode($_GET['query']);
$url = "https://en.wikipedia.org/api/rest_v1/page/summary/{$query}";

// Initialize a cURL session
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true); // Allow redirects
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); // Optional: disable SSL verification if needed

// Execute the request
$response = curl_exec($ch);

// Check for cURL errors
if (curl_errno($ch)) {
    $error_msg = curl_error($ch);
    curl_close($ch);
    echo json_encode([
        "success" => false,
        "error" => "cURL error: " . $error_msg
    ]);
    exit;
}

// Get the HTTP status code to make sure it's 200
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($httpCode !== 200) {
    echo json_encode([
        "success" => false,
        "error" => "Wikipedia API returned HTTP status code " . $httpCode
    ]);
    exit;
}

$data = json_decode($response, true);

if (isset($data['extract']) && isset($data['content_urls']['desktop']['page'])) {
    echo json_encode([
        "success" => true,
        "summary" => $data['extract'],
        "fullUrl" => $data['content_urls']['desktop']['page']
    ]);
} else {
    echo json_encode([
        "success" => false,
        "error" => "No valid summary found for the query."
    ]);
}
?>
