<?php
header('Content-Type: application/json');

// Get the country code (ISO 3166-1 alpha-2), default to 'US' if not provided
$countryCode = isset($_GET['countryCode']) ? $_GET['countryCode'] : 'US';

// Use HTTPS for the API call (if supported)
$apiUrl = "https://api.worldbank.org/v2/country/{$countryCode}/indicator/";

// Define the economic indicators we want (GDP, Unemployment rate, etc.)
$indicators = [
    'NY.GDP.MKTP.CD' => 'GDP (current US$)', // GDP
    'SL.UEM.TOTL.ZS' => 'Unemployment Rate (%)', // Unemployment rate
    'NE.EXP.GNFS.CD' => 'Exports of Goods and Services (current US$)', // Exports
    'NE.IMP.GNFS.CD' => 'Imports of Goods and Services (current US$)' // Imports
];

$results = [];
foreach ($indicators as $indicatorCode => $indicatorName) {
    // Increase per_page if necessary to ensure that the 2024 data appears in the results
    $response = file_get_contents("{$apiUrl}{$indicatorCode}?format=json&per_page=100");
    $data = json_decode($response, true);

    if (isset($data[1]) && count($data[1]) > 0) {
        // Sort the data by year in descending order (most recent first)
        usort($data[1], function($a, $b) {
            return $b['date'] - $a['date'];
        });

        // First try to find the data specifically for the year 2024
        $year2024Data = null;
        foreach ($data[1] as $entry) {
            if ($entry['date'] === "2024" && !is_null($entry['value'])) {
                $year2024Data = $entry;
                break;
            }
        }

        // If 2024 data is found, use it; otherwise, fall back to the first non-null value from the sorted list
        if ($year2024Data !== null) {
            $latestYearData = $year2024Data;
        } else {
            $latestYearData = null;
            foreach ($data[1] as $entry) {
                if (!is_null($entry['value'])) {
                    $latestYearData = $entry;
                    break;
                }
            }
        }

        // Set the results for this indicator
        if ($latestYearData) {
            $results[$indicatorName] = [
                'value' => $latestYearData['value'],
                'year' => $latestYearData['date']
            ];
        } else {
            $results[$indicatorName] = ['value' => 'No data available', 'year' => 'N/A'];
        }
    } else {
        $results[$indicatorName] = ['value' => 'No data available', 'year' => 'N/A'];
    }
}

// Output the results as JSON
echo json_encode($results);
?>