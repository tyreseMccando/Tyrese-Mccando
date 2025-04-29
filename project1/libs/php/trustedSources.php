<?php
// Global default trusted sources (used if a country is not explicitly mapped).
$globalTrustedSources = ["reuters", "al-jazeera-english", "bbc-news"];

// Trusted sources bank using ISO country codes as keys.
// If you want a more refined mapping, consider checking NewsAPI's sources list and tailoring the selections.
$trustedSourcesBank = [
    "AE" => ["al-jazeera-english", "reuters"],            // United Arab Emirates
    "AR" => ["reuters"],                                    // Argentina (fallback)
    "AT" => ["reuters"],                                    // Austria (fallback)
    "AU" => ["abc-news-au", "news-com-au", "reuters"],      // Australia
    "BE" => ["reuters"],                                    // Belgium (fallback)
    "BG" => ["reuters"],                                    // Bulgaria (fallback)
    "BR" => ["reuters"],                                    // Brazil (fallback)
    "CA" => ["cbc-news", "reuters"],                        // Canada
    "CH" => ["reuters"],                                    // Switzerland (fallback)
    "CN" => ["reuters"],                                    // China (NewsAPI coverage is limited, using fallback)
    "CO" => ["reuters"],                                    // Colombia (fallback)
    "CU" => ["reuters"],                                    // Cuba (fallback)
    "CZ" => ["reuters"],                                    // Czech Republic (fallback)
    "DE" => ["dw", "reuters"],                              // Germany
    "DK" => ["reuters"],                                    // Denmark (fallback)
    "EG" => ["reuters"],                                    // Egypt (fallback)
    "ES" => ["el-mundo", "reuters"],                        // Spain – assuming "el-mundo" is available
    "FI" => ["reuters"],                                    // Finland (fallback)
    "FR" => ["france24", "reuters"],                        // France
    "GB" => ["bbc-news", "the-guardian-uk", "reuters"],     // United Kingdom
    "GR" => ["reuters"],                                    // Greece (fallback)
    "HK" => ["reuters"],                                    // Hong Kong (fallback)
    "HU" => ["reuters"],                                    // Hungary (fallback)
    "ID" => ["reuters"],                                    // Indonesia (fallback)
    "IE" => ["reuters"],                                    // Ireland (fallback)
    "IL" => ["reuters"],                                    // Israel (fallback)
    "IN" => ["the-times-of-india", "reuters"],              // India
    "IT" => ["reuters"],                                    // Italy (fallback)
    "JP" => ["nhk-news", "reuters"],                        // Japan
    "KR" => ["reuters"],                                    // South Korea (fallback)
    "LU" => ["reuters"],                                    // Luxembourg (fallback)
    "MX" => ["reuters"],                                    // Mexico (fallback)
    "MY" => ["reuters"],                                    // Malaysia (fallback)
    "NL" => ["nos", "reuters"],                             // Netherlands – assuming "nos" is available
    "NO" => ["reuters"],                                    // Norway (fallback)
    "NZ" => ["reuters"],                                    // New Zealand (fallback)
    "PH" => ["reuters"],                                    // Philippines (fallback)
    "PL" => ["reuters"],                                    // Poland (fallback)
    "PT" => ["reuters"],                                    // Portugal (fallback)
    "RO" => ["reuters"],                                    // Romania (fallback)
    "RU" => ["reuters"],                                    // Russia (using Reuters as a neutral fallback)
    "SA" => ["al-jazeera-english", "reuters"],              // Saudi Arabia
    "SE" => ["svt", "reuters"],                             // Sweden – assuming "svt" is available
    "SG" => ["reuters"],                                    // Singapore (fallback)
    "TH" => ["reuters"],                                    // Thailand (fallback)
    "TR" => ["reuters"],                                    // Turkey (fallback)
    "TW" => ["reuters"],                                    // Taiwan (fallback)
    "UA" => ["reuters"],                                    // Ukraine (fallback)
    "US" => ["cnn", "the-new-york-times", "associated-press", "usa-today", "reuters"], // United States
    "VE" => ["reuters"]                                     // Venezuela (fallback)
    // You can add additional country codes and sources as needed.
];

// Helper function to get trusted sources for a given country code.
function getTrustedSourcesForCountry($countryCode) {
    global $trustedSourcesBank, $globalTrustedSources;
    $code = strtoupper($countryCode);
    if (isset($trustedSourcesBank[$code])) {
        return $trustedSourcesBank[$code];
    }
    return $globalTrustedSources;
}

// Example usage:
$countryCode = "IN"; // Change this code to test different countries.
$trustedSources = getTrustedSourcesForCountry($countryCode);
echo "Trusted sources for {$countryCode}: " . implode(", ", $trustedSources);
?>
