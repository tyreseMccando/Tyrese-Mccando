<?php
header('Content-Type: application/json');

// API keys (Replace with your actual keys)
$openCageKey = "2224462e13d54134bebdc54f1383956e";
$openWeatherKey = "88797e3cdf674050e4a4cbffd3b62a93";
$exchangeRatesKey = "7895dab6fff64d17bceef8fdd195cb0d";

if (isset($_GET['code'])) {
    $countryCode = strtoupper($_GET['code']); // Convert to uppercase

    // Fetch country data
    $countryData = getCountryInfo($countryCode);
    $weatherData = getWeather($countryData['capital']);
    $exchangeRate = getExchangeRate($countryData['currency']);

    // Combine results
    $response = [
        "name" => $countryData['name'],
        "capital" => $countryData['capital'],
        "population" => $countryData['population'],
        "currency" => $countryData['currency'],
        "exchangeRate" => $exchangeRate,
        "weather" => $weatherData,
        "wikipedia" => "https://en.wikipedia.org/wiki/" . urlencode($countryData['name'])
    ];

    echo json_encode($response);
} else {
    echo json_encode(["error" => "No country code provided."]);
}

// Function to get country details from RestCountries API
function getCountryInfo($countryCode) {
    $url = "https://restcountries.com/v3.1/alpha/" . $countryCode;
    $data = json_decode(file_get_contents($url), true);
    
    if (!$data) return ["error" => "Invalid country code"];

    return [
        "name" => $data[0]["name"]["common"],
        "capital" => $data[0]["capital"][0] ?? "N/A",
        "population" => $data[0]["population"] ?? "Unknown",
        "currency" => array_keys($data[0]["currencies"])[0] ?? "N/A"
    ];
}

// Function to get weather data from OpenWeather API
function getWeather($city) {
    global $openWeatherKey;
    if ($city === "N/A") return "No data";
    
    $url = "https://api.openweathermap.org/data/2.5/weather?q=" . urlencode($city) . "&appid=" . $openWeatherKey . "&units=metric";
    $data = json_decode(file_get_contents($url), true);

    return isset($data["main"]) ? $data["weather"][0]["description"] . ", " . $data["main"]["temp"] . "°C" : "Weather data unavailable";
}

// Function to get exchange rate from Open Exchange Rates API
function getExchangeRate($currencyCode) {
    global $exchangeRatesKey;
    if ($currencyCode === "N/A") return "No data";
    
    $url = "https://openexchangerates.org/api/latest.json?app_id=" . $exchangeRatesKey;
    $data = json_decode(file_get_contents($url), true);

    return isset($data["rates"][$currencyCode]) ? "1 USD = " . $data["rates"][$currencyCode] . " " . $currencyCode : "Exchange rate unavailable";
}
?>
