<?php
// Enable error reporting for debugging (disable in production)
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header("Content-Type: application/json");

// Global default trusted sources (used if a country is not explicitly mapped)
$globalTrustedSources = ["reuters", "al-jazeera-english", "bbc-news"];

// Trusted sources bank using ISO country codes (from REST Countries API)
// Expand or adjust this mapping based on available NewsAPI source identifiers.
$trustedSourcesBank = [
    "US" => ["cnn", "the-new-york-times", "associated-press", "usa-today", "reuters"],
    "GB" => ["bbc-news", "the-guardian-uk", "reuters"],
    "CA" => ["cbc-news", "reuters"],
    "AU" => ["abc-news-au", "news-com-au", "reuters"],
    "IN" => ["the-times-of-india", "reuters"],
    // Add additional countries as needed...
];

// Helper function to return the trusted sources for a given country code.
function getTrustedSourcesForCountry($countryCode) {
    global $trustedSourcesBank, $globalTrustedSources;
    $code = strtoupper($countryCode);
    if (isset($trustedSourcesBank[$code])) {
        return $trustedSourcesBank[$code];
    }
    return $globalTrustedSources;
}

// Retrieve pageSize if provided; default is 20
$pageSize = isset($_GET['pageSize']) ? intval($_GET['pageSize']) : 20;
$apiKey = "c4979a87ab5442f59fc57c55de082000";

// Retrieve the country code from GET (defaulting to 'US' if none provided)
$countryCode = isset($_GET['country']) ? $_GET['country'] : 'US';

// Get trusted sources for the provided country
$sourcesArray = getTrustedSourcesForCountry($countryCode);
$sourcesParam = implode(",", $sourcesArray);

// Optional: include a keyword query if provided
$query = isset($_GET['query']) ? urlencode($_GET['query']) : '';

// Build the NewsAPI URL using the Everything endpoint filtered by the trusted sources
$newsApiUrl = "https://newsapi.org/v2/everything?sources=" . urlencode($sourcesParam);
if (!empty($query)) {
    $newsApiUrl .= "&q=" . $query;
}
$newsApiUrl .= "&sortBy=publishedAt&language=en&pageSize={$pageSize}&apiKey=" . $apiKey;

// Initialize and execute cURL
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $newsApiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
curl_setopt($ch, CURLOPT_USERAGENT, "Project1 Gazetteer/1.0 (http://localhost/project1/gazetteer)");

$response = curl_exec($ch);

if (curl_errno($ch)) {
    $error_msg = curl_error($ch);
    curl_close($ch);
    echo json_encode(["status" => "error", "message" => "cURL Error: " . $error_msg]);
    exit;
}
curl_close($ch);

$responseData = json_decode($response, true);
if ($responseData && isset($responseData["status"]) && $responseData["status"] === "ok") {
    echo $response;
} else {
    $message = isset($responseData["message"]) ? $responseData["message"] : "Failed to fetch news";
    echo json_encode(["status" => "error", "message" => $message]);
}
?>
