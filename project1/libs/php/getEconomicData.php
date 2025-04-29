<?php
header('Content-Type: application/json');

// Input Validation: ISO 3166-1 alpha-2 country code
if (!isset($_GET['countryCode']) || !preg_match('/^[A-Za-z]{2}$/', $_GET['countryCode'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid or missing countryCode parameter. Expected ISO 3166-1 alpha-2 code.']);
    exit();
}
$countryCode = strtoupper($_GET['countryCode']);

// Base API URL for World Bank
$apiBaseUrl = "https://api.worldbank.org/v2/country/{$countryCode}/indicator/";

// Economic indicators mapping
$indicators = [
    'NY.GDP.MKTP.CD'   => 'GDP (current US$)',
    'SL.UEM.TOTL.ZS'   => 'Unemployment Rate (%)',
    'NE.EXP.GNFS.CD'   => 'Exports of Goods and Services (current US$)',
    'NE.IMP.GNFS.CD'   => 'Imports of Goods and Services (current US$)'
];

$results = [];
foreach ($indicators as $code => $label) {
    $url = "{$apiBaseUrl}{$code}?format=json&per_page=100";

    // Network/Error Handling via cURL
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
    curl_setopt($ch, CURLOPT_HTTP_VERSION, CURL_HTTP_VERSION_1_1);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

    if (curl_errno($ch)) {
        $err = curl_error($ch);
        curl_close($ch);
        http_response_code(502);
        echo json_encode(['error' => "Network error fetching {$label}: {$err}"]);
        exit();
    }
    curl_close($ch);

    // HTTP Status Check
    if ($httpCode !== 200) {
        http_response_code($httpCode);
        echo json_encode(['error' => "World Bank API returned HTTP status {$httpCode} for {$label}."]);
        exit();
    }

    // JSON Decode Check
    $data = json_decode($response, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        http_response_code(500);
        echo json_encode(['error' => 'Error decoding JSON: ' . json_last_error_msg()]);
        exit();
    }

    // Extract the most recent non-null data point
    if (isset($data[1]) && is_array($data[1]) && count($data[1]) > 0) {
        usort($data[1], fn($a, $b) => (int)$b['date'] - (int)$a['date']);
        $entry = null;
        foreach ($data[1] as $point) {
            if (!is_null($point['value'])) {
                $entry = $point;
                break;
            }
        }
        if ($entry) {
            $results[$label] = ['value' => $entry['value'], 'year' => $entry['date']];
        } else {
            $results[$label] = ['value' => 'No data available', 'year' => 'N/A'];
        }
    } else {
        $results[$label] = ['value' => 'No data available', 'year' => 'N/A'];
    }
}

// Send JSON response
http_response_code(200);
echo json_encode($results);
exit();
?>