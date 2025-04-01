<?php
header("Content-Type: application/json");

$apiKey = "c4979a87ab5442f59fc57c55de082000";  // 🔹 Replace with your NewsAPI key
$newsApiUrl = "https://newsapi.org/v2/top-headlines?country=us&category=general&pageSize=5&apiKey=" . $apiKey;

$response = file_get_contents($newsApiUrl);

if ($response) {
    echo $response;
} else {
    echo json_encode(["status" => "error", "message" => "Failed to fetch news"]);
}
?>
