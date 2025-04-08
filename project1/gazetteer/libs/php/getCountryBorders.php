<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

// Debugging: Display all errors (remove this for production)
ini_set('display_errors', 1);
error_reporting(E_ALL);

// Define the root path for the project
$root_path = rtrim($_SERVER['DOCUMENT_ROOT'], '/') . '/project1/gazetteer/';

// Construct the full file path to the GeoJSON data
$file_path = $root_path . 'libs/json/countryBorders.geo.json';

// Debugging: Output the constructed file path for verification (optional, remove in production)
error_log('Constructed file path: ' . $file_path);  // Logs the file path to the error log

// Check if the file exists at the specified path
if (file_exists($file_path)) {
    // Read the file contents and output as JSON
    $data = file_get_contents($file_path);
    echo $data;  // Output the content of the file as JSON
} else {
    // If the file doesn't exist, output an error and provide debugging information
    error_log('File not found. Attempted to load file: ' . $file_path);  // Log the error to the server log
    header('HTTP/1.1 404 Not Found');
    echo json_encode(["error" => "Country borders data not found."]);
}
?>