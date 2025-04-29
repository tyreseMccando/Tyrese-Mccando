<?php
header('Content-Type: application/json');

// Validate query parameter
if (!isset($_GET['query']) || trim($_GET['query']) === '') {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'No query provided.'
    ]);
    exit;
}

$queryRaw = trim($_GET['query']);
$query = urlencode($queryRaw);
$url = "https://en.wikipedia.org/api/rest_v1/page/summary/{$query}";

$response = false;
$httpCode = 0;

// Use cURL if available
if (function_exists('curl_init')) {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
    curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);
    // Optional: disable SSL peer verification locally; remove in production
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

    if (curl_errno($ch)) {
        $err = curl_error($ch);
        curl_close($ch);
        http_response_code(502);
        echo json_encode([
            'success' => false,
            'error'   => "Network error fetching summary: {$err}"
        ]);
        exit;
    }
    curl_close($ch);
} else {
    // Fallback to file_get_contents
    $context = stream_context_create([
        'http' => ['ignore_errors' => true, 'timeout' => 10]
    ]);
    $response = @file_get_contents($url, false, $context);
    if ($response === false) {
        http_response_code(502);
        echo json_encode([
            'success' => false,
            'error'   => 'Network error fetching summary.'
        ]);
        exit;
    }
    // Parse HTTP status code from response headers
    if (isset($http_response_header) && preg_match('#HTTP/\d+\.\d+\s+(\d+)#', $http_response_header[0], $matches)) {
        $httpCode = (int)$matches[1];
    }
}

// HTTP status check
if ($httpCode !== 200) {
    http_response_code($httpCode ?: 502);
    echo json_encode([
        'success' => false,
        'error'   => "Wikipedia API returned HTTP status code {$httpCode}."
    ]);
    exit;
}

// Decode JSON response
$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error'   => 'JSON decode error: ' . json_last_error_msg()
    ]);
    exit;
}

// Validate extracted fields
if (isset($data['extract']) && isset($data['content_urls']['desktop']['page'])) {
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'summary' => $data['extract'],
        'fullUrl' => $data['content_urls']['desktop']['page']
    ]);
} else {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'error'   => "No valid summary found for query: {$queryRaw}."
    ]);
}
exit;
?>
