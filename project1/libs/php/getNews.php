<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

require_once 'config.php';

// --- Input Validation & Sanitization ---
// Country code (ISO 3166-1 alpha-2)
if (!isset($_GET['country']) || !preg_match('/^[A-Za-z]{2}$/', $_GET['country'])) {
    http_response_code(400);
    echo json_encode([
        'status'  => 'error',
        'message' => 'Invalid or missing country parameter. Expecting ISO 3166-1 alpha-2 code.'
    ]);
    exit;
}
$countryCode = strtoupper($_GET['country']);

// pageSize (optional, default 20, between 1 and 100)
$pageSize = isset($_GET['pageSize']) ? intval($_GET['pageSize']) : 20;
if ($pageSize < 1 || $pageSize > 100) {
    http_response_code(400);
    echo json_encode([
        'status'  => 'error',
        'message' => 'Invalid pageSize parameter. Must be between 1 and 100.'
    ]);
    exit;
}

// query (optional, max length 200 chars)
$query = isset($_GET['query']) ? trim($_GET['query']) : '';
if (strlen($query) > 200) {
    http_response_code(400);
    echo json_encode([
        'status'  => 'error',
        'message' => 'Query parameter too long. Maximum 200 characters.'
    ]);
    exit;
}

// --- Determine Trusted Sources ---
$globalTrustedSources = ['reuters', 'al-jazeera-english', 'bbc-news'];
$trustedSourcesBank = [
    'US' => ['cnn', 'the-new-york-times', 'associated-press', 'usa-today', 'reuters'],
    'GB' => ['bbc-news', 'the-guardian-uk', 'reuters'],
    'CA' => ['cbc-news', 'reuters'],
    'AU' => ['abc-news-au', 'news-com-au', 'reuters'],
    'IN' => ['the-times-of-india', 'reuters']
];
function getTrustedSourcesForCountry($code) {
    global $trustedSourcesBank, $globalTrustedSources;
    $c = strtoupper($code);
    return $trustedSourcesBank[$c] ?? $globalTrustedSources;
}

$sourcesArray = getTrustedSourcesForCountry($countryCode);
$sourcesParam = implode(',', $sourcesArray);

// --- Build NewsAPI URL ---
$apiKey     = API_KEY; // defined in config.php
$newsApiUrl = "https://newsapi.org/v2/everything?sources=" . urlencode($sourcesParam) .
              "&sortBy=publishedAt&language=en&pageSize={$pageSize}&apiKey=" . urlencode($apiKey);
if ($query !== '') {
    $newsApiUrl .= '&q=' . urlencode($query);
}

// --- Network Request with cURL ---
$ch = curl_init($newsApiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

// Network error handling
if (curl_errno($ch)) {
    $err = curl_error($ch);
    curl_close($ch);
    http_response_code(502);
    echo json_encode([
        'status'  => 'error',
        'message' => 'Network error: ' . $err
    ]);
    exit;
}
curl_close($ch);

// HTTP status check
if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo json_encode([
        'status'  => 'error',
        'message' => "NewsAPI returned HTTP status {$httpCode}."
    ]);
    exit;
}

// --- Decode and Validate JSON ---
$data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
    echo json_encode([
        'status'  => 'error',
        'message' => 'JSON decode error: ' . json_last_error_msg()
    ]);
    exit;
}

// Check API response status
if (isset($data['status']) && $data['status'] === 'ok') {
    http_response_code(200);
    echo json_encode($data);
} else {
    $msg = $data['message'] ?? 'Failed to fetch news';
    http_response_code(502);
    echo json_encode([
        'status'  => 'error',
        'message' => $msg
    ]);
}
exit;
?>