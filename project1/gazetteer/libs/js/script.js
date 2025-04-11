// ============================================================
// INITIALIZE LEAFLET MAP WITH LAYER CONTROL
// ============================================================

// Set up tile layers first
var tileLayers = {
    osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }),
    dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://carto.com/">CARTO</a>'
    }),
    satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '&copy; <a href="https://www.esri.com/">Esri</a>'
    })
};

// Initialize map WITHOUT setting view yet
var map = L.map('map');

// Check localStorage for saved map position
let savedCenter = localStorage.getItem("mapCenter");
let savedZoom = localStorage.getItem("mapZoom");

if (savedCenter && savedZoom) {
    let centerArr = JSON.parse(savedCenter);
    map.setView(centerArr, parseInt(savedZoom));
} else {
    map.setView([20, 0], 2); // default fallback
}

// Add default tile layer (OpenStreetMap)
var currentTileLayer = tileLayers.osm.addTo(map);

// Save map view to localStorage on move/zoom
map.on("moveend", function () {
    const center = map.getCenter();
    const zoom = map.getZoom();

    localStorage.setItem("mapCenter", JSON.stringify([center.lat, center.lng]));
    localStorage.setItem("mapZoom", zoom);
});

// ============================================================
// ADD LEAFLET LAYER CONTROL
// ============================================================
L.control.layers({
    'OpenStreetMap': tileLayers.osm,
    'Dark': tileLayers.dark,
    'Satellite': tileLayers.satellite
}, {}).addTo(map);

// Add Leaflet EasyButtons for each modal (as before)
L.easyButton('fa-cloud-sun', function () {
    // Open the weather modal when the button is clicked
    $('#weatherModal').modal('show');
}).addTo(map);
/*
L.easyButton('fa-newspaper', function () {
    // Open the news modal when the button is clicked
    $('#newsModal').modal('show');
}).addTo(map);
*/
// Add Leaflet EasyButton for the Geographical Information modal
L.easyButton('fa-globe', function() {
    // Get the selected country code from the dropdown
    const selectedCountryCode = $('#countrySelect').val();  // Assuming the dropdown has id "countrySelect"

    // Ensure that a country is selected before fetching info
    if (selectedCountryCode) {
        openGeoInfoModal(selectedCountryCode);  // Pass the selected country code to fetch and show the modal
    } else {
        alert('Please select a country first!');
    }
}).addTo(map);

// EasyButton for Economic Overview Modal
L.easyButton('fa-chart-line', function() {
    // Get the selected country code from the dropdown
    const selectedCountryCode = $('#countrySelect').val(); 

    if (selectedCountryCode) {
        // Trigger the economic data fetch function when the button is clicked
        fetchEconomicData(selectedCountryCode);
    } else {
        alert('Please select a country first!');
    }
}).addTo(map);

// Currency Converter Button + Modal Setup
L.easyButton('fa-exchange-alt', function () {
    $('#currencyConverterModal').modal('show');
    $('#amount').val('');
    $('#conversionResult').html('');
}).addTo(map);

L.easyButton('fa-book', function () {
    // Get the selected country's full name from the dropdown option text.
    var selectedCountryName = $('#countrySelect option:selected').text().trim();
    
    if (!selectedCountryName || selectedCountryName === "Select a country...") {
        alert('Please select a country first!');
        return;
    }
    
    // Use wikiQueryMapping to find the valid Wikipedia query term.
    // If not found, fall back to converting the full name to lowercase.
    var query = wikiQueryMapping[selectedCountryName] || selectedCountryName.toLowerCase().replace(/\s+/g, '_');
    
    console.log("Using Wikipedia query:", query);
    fetchWikipediaSummary(query);
}).addTo(map);

// Add an easyButton to open the public holidays modal
L.easyButton('fa-calendar', function () {
    $('#holidaysModal').modal('show');
}).addTo(map);

// ============================================================
// DISPLAY CURRENCY
// ============================================================

$('#currencyConverterModal').on('shown.bs.modal', function () {
    loadCurrencies();
});

function loadCurrencies() {
    $.ajax({
        url: 'libs/php/getCurrencies.php',
        method: 'GET',
        dataType: 'json',
        success: function(data) {
            const toCurrencySelect = $('#toCurrency');
            toCurrencySelect.empty();
            data.forEach(function(currency) {
                toCurrencySelect.append(`<option value="${currency}">${currency}</option>`);
            });
            const selectedCountryCode = $('#countrySelect').val();
            getFromCurrency(selectedCountryCode);
        },
        error: function() {
            console.error('Error fetching currencies');
        }
    });
}

function getFromCurrency(countryCode) {
    $.ajax({
        url: `https://restcountries.com/v3.1/alpha/${countryCode}`,
        method: 'GET',
        dataType: 'json',
        success: function(data) {
            const country = data[0];
            const currencyCode = Object.keys(country.currencies)[0];
            const fromCurrencySelect = $('#fromCurrency');
            fromCurrencySelect.empty();
            fromCurrencySelect.append(`<option value="${currencyCode}">${currencyCode}</option>`);
        },
        error: function() {
            console.error('Error fetching country currency');
        }
    });
}

function triggerLiveConversion() {
    const from = $('#fromCurrency').val();
    const to = $('#toCurrency').val();
    const amt = parseFloat($('#amount').val());

    if (!from || !to || isNaN(amt) || amt <= 0) {
        $('#conversionResult').html('');
        return;
    }

    $('#conversionResult').html('Converting...');

    $.ajax({
        url: 'libs/php/convertCurrency.php',
        method: 'GET',
        dataType: 'json', // 🔥 This ensures proper parsing
        data: {
            fromCurrency: from,
            toCurrency: to,
            amount: amt
        },
        success: function (data) {
            if (data.success) {
                $('#conversionResult').html(`${amt} ${from} = ${data.convertedAmount.toFixed(2)} ${to}`);
            } else {
                $('#conversionResult').html('Conversion failed.');
            }
        },
        error: function () {
            $('#conversionResult').html('Request failed.');
        }
    });
}

$(document).ready(function () {
    $('#amount').on('input', triggerLiveConversion);
    $('#fromCurrency').on('change', triggerLiveConversion);
    $('#toCurrency').on('change', triggerLiveConversion);
});

// Adjust map size on window resize
window.addEventListener("resize", function () {
    map.invalidateSize();
});

// Ensure map container fills the screen
function resizeMap() {
    var mapContainer = document.getElementById('map');
    mapContainer.style.height = window.innerHeight + "px";
    mapContainer.style.width = window.innerWidth + "px";
}

// Call the resize function to set the map container size
resizeMap();

// Re-adjust map size when the window is resized
window.addEventListener("resize", resizeMap);

// Layer to hold country borders
var countryBorderLayer = L.geoJSON(null, {
    style: {
        color: "red", 
        weight: 2,    
        opacity: 1,
        fillOpacity: 0.2
    }
}).addTo(map);

// ============================================================
// LOAD COUNTRY BORDER GEOJSON FILE
// ============================================================
var countryBorders = null;

// Load country borders from the PHP backend
function loadCountryBorders() {
    $.getJSON("libs/php/getCountryBorders.php", function (data) {
        // Log the raw data to check the response
        console.log("Raw data:", data);

        // Check if the data has the expected 'features' array and it's not empty
        if (data && data.features && data.features.length > 0) {
            countryBorders = data;
            console.log("Country borders loaded.");
        } else {
            console.error("No valid country borders data found.");
        }
    }).fail(function (jqXHR, textStatus, errorThrown) {
        // Log the error details for debugging
        console.error("Error fetching country borders from getCountryBorders.php:", textStatus, errorThrown);
    });
}

// ============================================================
// Modify the getUserLocation function to select the country
// ============================================================
function getUserLocation() {
    $("#loading").show();  // Show spinner

    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            function (position) {
                let userLat = position.coords.latitude;
                let userLon = position.coords.longitude;

                console.log("User Location:", userLat, userLon);

                // Center the map on the user's location
                map.setView([userLat, userLon], 6);
                map.invalidateSize();
                $("#loading").hide(); // Hide spinner

                // Fetch country details using the user's coordinates
                getCountryFromCoords(userLat, userLon);
            },
            function (error) {
                $("#loading").hide();  // Hide spinner on failure
                $("#userLocation").text("Unable to determine location.");
                $("#error-message").text("Geolocation failed: " + error.message).fadeIn();

                setTimeout(() => {
                    $("#error-message").fadeOut();
                }, 5000);
            }
        );
    } else {
        $("#loading").hide();
        $("#userLocation").text("Geolocation is not supported by this browser.");
    }
}

// ============================================================
// Fetch country information using Geonames API
// ============================================================
function getCountryFromCoords(lat, lon) {
    $.ajax({
        url: "https://secure.geonames.org/countryCodeJSON",  // use secure endpoint
        method: "GET",
        dataType: "json",
        data: {
            lat: lat,
            lng: lon,
            username: "tyresejm03"  // ensure this username is registered and active
        },
        success: function(response) {
            if (response.countryCode) {
                let countryCode = response.countryCode;
                let countrySelect = $("#countrySelect");
                countrySelect.val(countryCode).change();

                let countryName = $("#countrySelect option[value='" + countryCode + "']").text();
                $("#userLocation").html(`<strong>Current location:</strong> ${countryName || "Unknown Location"}`);
            } else {
                console.error("Unable to retrieve country information.", response);
                $("#userLocation").text("Could not determine country.");
            }
        },
        error: function(xhr, status, error) {
            console.error("Error fetching country from coordinates.", error);
            $("#userLocation").text("Error fetching country information.");
        }
    });
}

// ============================================================
// HIGHLIGHT COUNTRY BORDER ON MAP
// ============================================================
function highlightCountryBorder(countryCode) {
    if (!countryBorders) {
        console.warn("Country borders not loaded yet. Trying again...");
        setTimeout(function() {
            highlightCountryBorder(countryCode);  // Retry after a short delay
        }, 500);  // Try again after 500ms
        return;
    }

    // Clear previous border
    countryBorderLayer.clearLayers();

    // Find the matching country in GeoJSON
    let countryData = countryBorders.features.find(feature => feature.properties.iso_a2 === countryCode);

    if (countryData) {
        // Add new border for the selected country
        countryBorderLayer.addData(countryData);
        // Adjust the map to fit the bounds of the country
        map.fitBounds(L.geoJSON(countryData).getBounds());
    } else {
        console.warn("Country border not found for:", countryCode);
    }
}

// ============================================================
// FETCH AND POPULATE COUNTRY LIST
// ============================================================
function loadCountries() {
    $.ajax({
        url: "libs/php/getCountries.php",  // Now accessing PHP for countries
        method: "GET",
        dataType: "json",
        success: function (data) {
            if (data.error) {
                console.error(data.error);
                return;
            }

            data.sort((a, b) => a.name.localeCompare(b.name));

            data.forEach(country => {
                $("#countrySelect").append(
                    `<option value="${country.code}" data-lat="${country.lat}" data-lon="${country.lon}" data-currency="${country.currencyCode}">${country.name}</option>`
                );
            });

            console.log("Countries loaded.");
            getUserLocation();
        },
        error: function () {
            console.error("Failed to fetch country list.");
        }
    });
}

// ============================================================
// Event listener for country selection
// ============================================================
$("#countrySelect").on("change", function () {
    let countryCode = $(this).val();
    let lat = $(this).find(":selected").data("lat");
    let lon = $(this).find(":selected").data("lon");
    let currencyCode = $(this).find(":selected").data("currency");

    if (countryCode) {
        // Save the selected country code
        localStorage.setItem("selectedCountry", countryCode);

        map.setView([lat, lon], 6); // Change zoom level (6 is just an example)
        fetchCountryData(countryCode, lat, lon, currencyCode);
        highlightCountryBorder(countryCode);
        fetchPOIsForCountry(countryCode);
    }
});

// ============================================================
// Helper function to fetch country data (same as before)
// ============================================================
function fetchCountryData(code, lat, lon, currencyCode) {
    $.ajax({
        url: "libs/php/getCountryDetails.php",
        method: "GET",
        dataType: "json",
        data: { countryCode: code },
        success: function (data) {
            if (data.error) {
                console.error(data.error);
                return;
            }

            $("#countryName").text(data.name);
            $("#capital").text(data.capital);
            $("#population").text(data.population.toLocaleString());
            $("#currency").text(data.currency);
            $("#countryFlag").attr("src", data.flag);

            // Ensure the country name is URL-friendly for Wikipedia
            const wikiLink = `https://en.wikipedia.org/wiki/${encodeURIComponent(data.name)}`;
            $("#wikiLink").attr("href", wikiLink);  // Set the Wikipedia link

            fetchWeather(lat, lon);
            fetchExchangeRate(currencyCode);

            $("#countryModal").modal("show");
        },
        error: function () {
            console.error("Failed to fetch country data.");
        }
    });
}

// ============================================================
// FETCH WEATHER DATA
// ============================================================
function fetchWeather(lat, lon) {
    $.ajax({
        url: "libs/php/getWeather.php",
        method: "GET",
        data: { lat: lat, lon: lon },
        dataType: "json",
        success: function (response) {
            if (response.success) {
                $("#weather").text(`${response.weather}, ${response.temp}°C`);
            } else {
                console.error("Weather data unavailable:", response.error);
                $("#weather").text("Weather data unavailable. Please try again.");
            }
        },
        error: function () {
            console.error("Error retrieving weather information.");
            $("#weather").text("Weather data unavailable. Please check your connection and try again.");
        }
    });
}

// ============================================================
// FETCH WEATHER FORECAST FROM PHP BACKEND
// ============================================================
function fetchWeatherForecast(lat, lon) {
    $.ajax({
        url: "libs/php/getWeatherForecast.php",
        method: "GET",
        dataType: "json",
        data: { lat: lat, lon: lon },
        success: function (response) {
            if (response.success) {
                $("#forecast-1h").html(`${response.forecasts["1h"].description}, ${response.forecasts["1h"].temp}°C`);
                $("#forecast-3h").html(`${response.forecasts["3h"].description}, ${response.forecasts["3h"].temp}°C`);
                $("#forecast-12h").html(`${response.forecasts["12h"].description}, ${response.forecasts["12h"].temp}°C`);
                $("#forecast-24h").html(`${response.forecasts["24h"].description}, ${response.forecasts["24h"].temp}°C`);

                console.log("Weather forecast updated.");
            } else {
                console.error("Weather forecast error:", response.error);
                $(".forecast-data").html("Weather data unavailable.");
            }
        },
        error: function () {
            console.error("Error retrieving weather forecast.");
            $(".forecast-data").html("Weather data unavailable. Please try again.");
        }
    });
}

// Call this function when the weather modal is opened
$("#weatherModal").on("show.bs.modal", function () {
    let selectedCountry = $("#countrySelect option:selected");
    let lat = selectedCountry.data("lat");
    let lon = selectedCountry.data("lon");

    if (lat && lon) {
        fetchWeatherForecast(lat, lon);
    }
});

// ============================================================
// FETCH EXCHANGE RATE
// ============================================================
function fetchExchangeRate(currencyCode) {
    $.ajax({
        url: "libs/php/getExchangeRate.php",
        method: "GET",
        data: { currency: currencyCode },
        dataType: "json",
        success: function (response) {
            if (response.success) {
                $("#exchangeRate").text(`1 USD = ${response.rate} ${currencyCode}`);
            } else {
                $("#exchangeRate").text("Exchange rate unavailable. Please try again.");
            }
        },
        error: function () {
            console.error("Error retrieving exchange rate.");
            $("#exchangeRate").text("Exchange rate unavailable. Please check your connection and try again.");
        }
    });
}
/*
// ============================================================
// FETCH LATEST NEWS HEADLINES FROM getNews.php
// ============================================================
let countryMapping = {};

// Function to fetch countries data from the PHP endpoint and build the mapping
function loadCountryMapping() {
    $.ajax({
        url: "libs/php/getCountries.php", // Replace with the actual URL of your PHP file
        method: "GET",
        dataType: "json",
        success: function (data) {
            // Assuming data is an array of country objects:
            // e.g. { name: "United States", code: "US", lat: ..., lon: ..., currencyCode: ... }
            data.forEach(country => {
                if (country.code && country.name) {
                    // Use lowercase for the country code so lookups are consistent
                    countryMapping[country.code.toLowerCase()] = country.name;
                }
            });
            console.log("Country mapping loaded:", countryMapping);
        },
        error: function () {
            console.error("Failed to load country mapping from PHP endpoint.");
        }
    });
}

// Call this function early in your application load.
loadCountryMapping();

function fetchNews() {
    // Retrieve the selected country code directly from the dropdown element
    const selectedCountry = $("#countrySelect").val();
    
    // Use the country code directly as the query parameter without conversion
    const query = selectedCountry;
    
    $.ajax({
        url: "libs/php/getNews.php",  // Calls the PHP script updated to use everything endpoint
        method: "GET",
        data: { query: query, pageSize: 3 },
        dataType: "json",
        success: function (response) {
            if (response.status === "ok" && response.articles.length > 0) {
                let newsHTML = "";
                response.articles.forEach(article => {
                    newsHTML += `
                        <div class="news-item d-flex mb-3">
                            <img src="${article.urlToImage}" alt="News Image" class="news-img me-3" style="width: 100px; height: 75px; object-fit: cover;">
                            <div>
                                <a href="${article.url}" target="_blank" class="news-title">${article.title}</a>
                                <p class="text-muted small">${article.source.name}</p>
                            </div>
                        </div>`;
                });
                $("#newsContent").html(newsHTML);
            } else {
                $("#newsContent").html("<p>No news available at the moment.</p>");
            }
        },
        error: function () {
            $("#newsContent").html("<p>Failed to fetch news. Please try again later.</p>");
        }
    });
}

// Refresh news automatically if a new country is selected while the news modal is open
$("#countrySelect").on("change", function () {
    if ($('#newsModal').hasClass('show')) { // Check if the modal is currently shown
        fetchNews();
    }
});

// Fetch news when the news modal is opened
$('#newsModal').on('show.bs.modal', fetchNews);
*/
// ============================================================
// DEFINE CUSTOM MARKER ICONS BASED ON CATEGORY
// ============================================================
var customIcons = {
    city: L.icon({
        iconUrl: 'libs/css/images/city.png', // Replace with your city icon path
        iconSize: [32, 32],  // Size of the icon
        iconAnchor: [16, 32], // Anchor point (where the icon points to)
        popupAnchor: [0, -32] // Popup position
    }),
    landmark: L.icon({
        iconUrl: 'libs/css/images/landmark.png', // Replace with your landmark icon path
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
    }),
    park: L.icon({
        iconUrl: 'libs/css/images/park.png', // Replace with your park icon path
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
    }),
    mountain: L.icon({
        iconUrl: 'libs/css/images/mountain.png', // Replace with your mountain icon path
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
    }),
    airport: L.icon({
        iconUrl: 'libs/css/images/airport.png', // Replace with your airport icon path
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
    }),
    default: L.icon({
        iconUrl: 'libs/css/images/default.png', // Replace with your default icon path
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
    })
};

// ============================================================
// FUNCTION TO FETCH POIs FOR SELECTED COUNTRY
// ============================================================

function fetchPOIsForCountry(countryCode) {
    // Clear existing markers
    markersLayer.clearLayers();

    const url = `libs/php/getPOIs.php?country=${countryCode}`;

    $.getJSON(url, function (pois) {
        if (pois.error) {
            console.error('Failed to fetch POIs:', pois.error);
            return;
        }

        // Loop through each POI and place a marker with a label on the map
        pois.forEach(poi => {
            var icon;
            // Assign the correct icon based on the POI category
            switch (poi.type) {
                case 'city':
                    icon = customIcons.city;
                    break;
                case 'landmark':
                    icon = customIcons.landmark;
                    break;
                case 'river':
                    icon = customIcons.park;
                    break;
                case 'mountain':
                    icon = customIcons.mountain;
                    break;
                case 'airport':
                    icon = customIcons.airport;
                    break;
                default:
                    icon = customIcons.default;
            }

            // Create a Leaflet marker with the selected custom icon
            let marker = L.marker([poi.lat, poi.lon], { icon: icon });

            // Popup content with a check for Wikipedia link
            let popupContent = `<strong>${poi.name}</strong>`;
            if (poi.wikipedia) {
                popupContent += `<br><a href="${poi.wikipedia}" target="_blank">More Info</a>`;
            } else {
                popupContent += `<br><em>No Wikipedia link available</em>`;
            }

            // Bind the popup and the tooltip to the marker
            marker.bindPopup(popupContent);
            marker.bindTooltip(poi.name, { permanent: true, direction: 'top' }).openTooltip();

            // Add the marker to the cluster group
            markersLayer.addLayer(marker);
        });
    });
}

var markersLayer = L.markerClusterGroup({
    showCoverageOnHover: false
}).addTo(map);

// Ensure POIs are fetched when a country is selected
loadCountryBorders();
loadCountries();

// ============================================================
// DISPLAY GEO MAP
// ============================================================

// Function to fetch and display geographical data
function fetchGeoInfo(countryCode) {
    $.ajax({
        url: 'libs/php/getGeoInfo.php',  // PHP file to fetch geographical data
        method: 'GET',
        dataType: 'json',
        data: { countryCode: countryCode }, // Send the selected country code to the backend
        success: function(response) {
            console.log('API Response:', response);  // Log the response for debugging

            if (response.success) {
                const countryData = response.data;

                // Populate the modal with the fetched data
                $('#geoCountryName').text(countryData.countryName);
                $('#geoCapital').text(countryData.capital);
                $('#geoLatitude').text(countryData.lat !== undefined ? countryData.lat : 'Latitude not available');
                $('#geoLongitude').text(countryData.lng !== undefined ? countryData.lng : 'Longitude not available');
                $('#geoArea').text(countryData.areaInSqKm !== undefined ? countryData.areaInSqKm + ' km²' : 'Area not available');
                $('#geoRegion').text(countryData.region !== undefined ? countryData.region : 'Region not available');
                $('#geoSubregion').text(countryData.subregion !== undefined ? countryData.subregion : 'Subregion not available');
                $('#geoTimezone').text(countryData.timezone !== undefined ? countryData.timezone : 'Timezone not available');
                $('#geoFlag').attr('src', `https://www.countryflags.io/${countryCode}/flat/64.png`);
            } else {
                console.error('API returned an error:', response);
            }
        },
        error: function() {
            console.error('Error fetching geographical data');
        }
    });
}


// Function to trigger opening the modal with geographical information
function openGeoInfoModal(countryCode) {
    console.log('Opening Geo Info Modal for country:', countryCode);  // Debugging log
    fetchGeoInfo(countryCode); // Fetch data for the selected country
    $('#geoInfoModal').modal('show'); // Show the modal
}

// ============================================================
// DISPLAY ECONOMIC DATA 
// ============================================================
function fetchEconomicData(countryCode) {
    $.ajax({
        url: 'libs/php/getEconomicData.php',
        method: 'GET',
        data: { countryCode: countryCode },
        dataType: 'json',
        success: function(data) {
            // Format GDP with commas using toLocaleString()
            $('#gdp').text(
                parseFloat(String(data['GDP (current US$)'].value).replace(/[^0-9.-]+/g, ""))
                .toLocaleString() + ' (' + data['GDP (current US$)'].year + ')'
            );
            
            // Format unemployment rate
            var unemploymentValue = data['Unemployment Rate (%)'].value;
            var unemploymentNumeric = parseFloat(unemploymentValue);
            var unemploymentDisplay = isNaN(unemploymentNumeric)
                ? unemploymentValue
                : (unemploymentNumeric.toLocaleString() + '%');
            $('#unemploymentRate').text(
                unemploymentDisplay + ' (' + data['Unemployment Rate (%)'].year + ')'
            );
            
            // Format Exports and Imports
            $('#exports').text(
                parseFloat(String(data['Exports of Goods and Services (current US$)'].value).replace(/[^0-9.-]+/g, ""))
                .toLocaleString() + ' (' + data['Exports of Goods and Services (current US$)'].year + ')'
            );
            $('#imports').text(
                parseFloat(String(data['Imports of Goods and Services (current US$)'].value).replace(/[^0-9.-]+/g, ""))
                .toLocaleString() + ' (' + data['Imports of Goods and Services (current US$)'].year + ')'
            );

            // Render chart if needed
            renderEconomicChart(data);
            $('#economicModal').modal('show');
        },
        error: function() {
            console.error('Error fetching economic data');
            alert('Could not fetch economic data. Please try again later.');
        }
    });
}

function renderEconomicChart(data) {
    if (window.myChart) {
        window.myChart.destroy();
    }
    
    var chartContainer = document.getElementById('economicChartContainer');
    chartContainer.innerHTML = '';
    var ctx = document.createElement('canvas');
    chartContainer.appendChild(ctx);

    var chartData = {
        labels: ['GDP', 'Unemployment Rate', 'Exports', 'Imports'],
        datasets: [{
            label: 'Economic Overview',
            data: [
                parseFloat(String(data['GDP (current US$)'].value).replace(/[^0-9.-]+/g, "")),
                parseFloat(data['Unemployment Rate (%)'].value),
                parseFloat(String(data['Exports of Goods and Services (current US$)'].value).replace(/[^0-9.-]+/g, "")),
                parseFloat(String(data['Imports of Goods and Services (current US$)'].value).replace(/[^0-9.-]+/g, ""))
            ],
            backgroundColor: [
                'rgba(54, 162, 235, 0.2)', 
                'rgba(255, 99, 132, 0.2)', 
                'rgba(255, 159, 64, 0.2)', 
                'rgba(75, 192, 192, 0.2)'
            ],
            borderColor: [
                'rgba(54, 162, 235, 1)', 
                'rgba(255, 99, 132, 1)', 
                'rgba(255, 159, 64, 1)', 
                'rgba(75, 192, 192, 1)'
            ],
            borderWidth: 1
        }]
    };

    window.myChart = new Chart(ctx, {
        type: 'bar',
        data: chartData,
        options: {
            scales: {
                y: {
                    ticks: {
                        callback: function(value) {
                            return value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

// ============================================================
// WIKIPEDIA SUMMARY
// ============================================================

function fetchWikipediaSummary(query) {
    console.log("Fetching Wikipedia summary for:", query);
    $('#wikiSummary').html('Loading summary...');
    $('#wikiFullLink').attr('href', '#');

    $.ajax({
        url: 'libs/php/getWikipediaSummary.php',
        method: 'GET',
        dataType: 'json',
        data: { query: query },
        success: function(response) {
            if (response.success) {
                $('#wikiSummary').html(response.summary);
                $('#wikiFullLink').attr('href', response.fullUrl);
            } else {
                $('#wikiSummary').html('No summary available for this query.');
                console.error(response.error);
            }
            $('#wikipediaModal').modal('show');
        },
        error: function() {
            $('#wikiSummary').html('Error retrieving Wikipedia summary.');
            $('#wikipediaModal').modal('show');
        }
    });
}


// ============================================================
// PUBLIC HOLIDAYS
// ============================================================

// Helper function to format numbers with commas (for example, when showing total holidays)
function numberWithCommas(x) {
    return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// Function to fetch public holidays data from the PHP endpoint
function fetchHolidays() {
    // Get the selected country code from the dropdown (assumes country codes are used, e.g., "GB", "US", etc.)
    const selectedCountry = $("#countrySelect").val();
    const query = selectedCountry;
    
    $.ajax({
        url: "libs/php/getPublicHolidays.php", // URL to the PHP file
        method: "GET",
        data: { query: query },
        dataType: "json",
        success: function(response) {
            if (response.status === "ok" && response.holidays.length > 0) {
                let holidaysHTML = "";
                // Optionally display total count of holidays with formatted numbers
                holidaysHTML += `<p><strong>Total Holidays: ${numberWithCommas(response.holidays.length)}</strong></p>`;
                
                // Loop over each holiday and build the HTML
                response.holidays.forEach(holiday => {
                    holidaysHTML += `
                        <div class="holiday-item mb-3">
                            <h6>${holiday.date}</h6>
                            <p>${holiday.localName} (${holiday.name})</p>
                        </div>`;
                });
                $("#holidaysContent").html(holidaysHTML);
            } else {
                $("#holidaysContent").html("<p>No public holidays data available.</p>");
            }
        },
        error: function() {
            $("#holidaysContent").html("<p>Failed to fetch public holidays. Please try again later.</p>");
        }
    });
}

// Refresh public holidays when a new country is selected while the modal is open
$("#countrySelect").on("change", function() {
    if ($('#holidaysModal').hasClass('show')) {
        fetchHolidays();
    }
});

// Fetch public holidays when the modal is opened
$('#holidaysModal').on('show.bs.modal', fetchHolidays);