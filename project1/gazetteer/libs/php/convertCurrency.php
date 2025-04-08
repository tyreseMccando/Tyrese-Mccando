<?php
// convertCurrency.php

// Get parameters from the request
$fromCurrency = $_GET['fromCurrency'] ?? null;
$toCurrency = $_GET['toCurrency'] ?? null;
$amount = $_GET['amount'] ?? null;

// Validate input parameters
if (!$fromCurrency || !$toCurrency || !$amount || !is_numeric($amount)) {
    echo json_encode(['success' => false, 'error' => 'Invalid input parameters.']);
    exit;
}

// Your API key
$apiKey = 'e285345743079f8f7d134974';

// API URL to fetch conversion rates
$apiUrl = "https://v6.exchangerate-api.com/v6/$apiKey/latest/$fromCurrency";

// Fetch data from the API
$response = file_get_contents($apiUrl);
if ($response === FALSE) {
    echo json_encode(['success' => false, 'error' => 'Failed to connect to the API.']);
    exit;
}

$data = json_decode($response, true);

// Directly check if the target currency exists
if (isset($data['conversion_rates'][$toCurrency])) {
    $rate = $data['conversion_rates'][$toCurrency];
    $convertedAmount = $amount * $rate;

    echo json_encode([
        'success' => true,
        'rate' => $rate,
        'convertedAmount' => $convertedAmount
    ]);
} else {
    echo json_encode(['success' => false, 'error' => 'Conversion rate for the target currency not found.']);
}
?>