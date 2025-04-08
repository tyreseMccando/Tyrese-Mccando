<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

// Check if country code is provided
if (!isset($_GET['country'])) {
    echo json_encode(['error' => 'Country code is required']);
    exit;
}

// Required parameters
$country = $_GET['country'];
$apiUsername = 'tyresejm03'; // GeoNames API username

// Optional parameters for filtering
$category = isset($_GET['category']) ? trim($_GET['category']) : '';
$term     = isset($_GET['term']) ? trim($_GET['term']) : '';

// Array of feature classes we want to include (existing categories)
$featureClasses = ['P', 'L', 'H', 'S', 'A']; 
// P = Populated places (city), L = Landmark, H = Mountain, S = River, A = Airport

$pois = [];
foreach ($featureClasses as $fclass) {
    // Fetch up to 20 items per feature class
    $url = "http://api.geonames.org/searchJSON?country=$country&maxRows=20&featureClass=$fclass&username=$apiUsername";
    $response = file_get_contents($url);

    if ($response !== false) {
        $data = json_decode($response, true);
        
        if (isset($data['geonames'])) {
            foreach ($data['geonames'] as $place) {
                if (isset($place['lat'], $place['lng'], $place['name'])) {
                    $pois[] = [
                        'name'      => $place['name'],
                        'lat'       => $place['lat'],
                        'lon'       => $place['lng'],
                        'wikipedia' => isset($place['wikipediaUrl']) ? 'https://' . $place['wikipediaUrl'] : '',
                        'type'      => categorizePOI($place['fclass']) // e.g. 'city', 'landmark', 'mountain', etc.
                    ];
                }
            }
        }
    }
}

// Apply optional category filter if provided (case-insensitive exact match)
if (!empty($category)) {
    $pois = array_filter($pois, function($poi) use ($category) {
        // strcasecmp returns 0 if strings are equal, ignoring case
        return strcasecmp($poi['type'], $category) === 0;
    });
}

// Apply optional search term filter if provided (case-insensitive substring match)
if (!empty($term)) {
    $pois = array_filter($pois, function($poi) use ($term) {
        // stripos returns false if the substring isn't found
        return stripos($poi['name'], $term) !== false;
    });
}

// Shuffle the POIs to mix categories only after filtering
shuffle($pois);

// Return the POIs as a JSON response
echo json_encode(array_values($pois)); // array_values() reindexes after filtering

// Function to categorize POIs based on their feature class
function categorizePOI($featureClass) {
    switch ($featureClass) {
        case 'P': return 'city';      // Populated places (cities, towns)
        case 'L': return 'landmark';  // Landmarks
        case 'H': return 'mountain';  // Mountains
        case 'S': return 'river';     // Rivers
        case 'A': return 'airport';   // Airports
        default:  return 'default';   // Catch-all for anything else
    }
}
?>
