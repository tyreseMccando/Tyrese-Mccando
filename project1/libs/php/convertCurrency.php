<?php
// libs/php/convertCurrency.php

header('Content-Type: application/json; charset=UTF-8');

// 1. Retrieve + sanitize inputs from either GET or POST
$fromCurrency = strtoupper(trim($_REQUEST['fromCurrency'] ?? ''));
$toCurrency   = strtoupper(trim($_REQUEST['toCurrency']   ?? ''));
$amountRaw    =               trim($_REQUEST['amount']       ?? '');

// 2. Presence check
if (!$fromCurrency || !$toCurrency) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Missing currency codes.'
    ]);
    exit;
}

// 3. Numeric amount check
if (!is_numeric($amountRaw) || ($amount = floatval($amountRaw)) <= 0) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Amount must be a positive number.'
    ]);
    exit;
}

// 4. IDENTICAL-CODES CASE: just echo back the same amount
if ($fromCurrency === $toCurrency) {
    echo json_encode([
        'success'         => true,
        'rate'            => 1.0,
        'convertedAmount' => round($amount, 2)
    ]);
    exit;
}

// 5. Validate ISO-4217 codes
if (!preg_match('/^[A-Z]{3}$/', $fromCurrency) ||
    !preg_match('/^[A-Z]{3}$/', $toCurrency)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Currency codes must be three uppercase letters.'
    ]);
    exit;
}

// 4. Fetch rates via cURL (with timeout + error checking)
$apiKey = 'e285345743079f8f7d134974';
$apiUrl = "https://v6.exchangerate-api.com/v6/$apiKey/latest/$fromCurrency";

$ch = curl_init($apiUrl);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 5,
    CURLOPT_FAILONERROR    => true, // 4xx/5xx → false
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr  = curl_error($ch);
curl_close($ch);

if ($response === false) {
    error_log("Currency API request failed: $curlErr");
    http_response_code(502);
    echo json_encode([
        'success' => false,
        'error'   => 'Unable to connect to currency service.'
    ]);
    exit;
}
if ($httpCode !== 200) {
    error_log("Currency API returned HTTP $httpCode: $response");
    http_response_code(502);
    echo json_encode([
        'success' => false,
        'error'   => 'Currency service returned an error.'
    ]);
    exit;
}

// 5. Decode + check for the specific conversion rate
$data = json_decode($response, true);
if (empty($data['conversion_rates'][$toCurrency])) {
    error_log("Conversion rate not found for $toCurrency");
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'Conversion rate not available.'
    ]);
    exit;
}

// 6. Compute + return
$rate            = floatval($data['conversion_rates'][$toCurrency]);
$convertedAmount = round($amount * $rate, 2);

echo json_encode([
    'success'         => true,
    'rate'            => $rate,
    'convertedAmount' => $convertedAmount
]);
?>