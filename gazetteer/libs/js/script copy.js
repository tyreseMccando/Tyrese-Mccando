// ============================================================
// INITIALIZE LEAFLET MAP
// ============================================================
var map = L.map('map').setView([20, 0], 2);

// Add OpenStreetMap tile layer
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Add Leaflet EasyButtons for each modal
L.easyButton('fa-cloud-sun', function () {
    // Open the weather modal when the button is clicked
    $('#weatherModal').modal('show');
}).addTo(map);

L.easyButton('fa-newspaper', function () {
    // Open the news modal when the button is clicked
    $('#newsModal').modal('show');
}).addTo(map);

L.easyButton('fa-map-marker-alt', function () {
    // Open the location modal when the button is clicked
    $('#locationModal').modal('show');
}).addTo(map);

L.easyButton('fa-search-plus', function () {
    // Open the reset zoom modal when the button is clicked
    $('#resetZoomModal').modal('show');
}).addTo(map);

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

// Load GeoJSON file containing country borders
function loadCountryBorders() {
    $.getJSON("libs/json/countryBorders.geo.json", function (data) {
        countryBorders = data;
        console.log("Country borders loaded.");
    }).fail(function () {
        console.error("Failed to load country borders.");
    });
}

// ============================================================
// GET USER LOCATION AND UPDATE MAP
// ============================================================
// Handle the "Find User Location" modal when opened
$('#locationModal').on('show.bs.modal', function () {
    $("#userLocation").text("Finding your location...");
    getUserLocation();
});

// Modify getUserLocation to update the modal with country name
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

                // Fetch country details and update modal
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
// REVERSE GEOCODING TO GET COUNTRY FROM COORDINATES
// ============================================================
// Ensure the country info modal opens and updates #userLocation with country name
function getCountryFromCoords(lat, lon) {
    $.ajax({
        url: "libs/php/getCountryByCoords.php",
        method: "GET",
        dataType: "json",
        data: { lat: lat, lon: lon },
        success: function (response) {
            console.log("Country API Response:", response); // Debugging
        
            if (response.success) {
                let countryCode = response.countryCode;
        
                // Find the country name using the dropdown
                let countryName = $("#countrySelect option[value='" + countryCode + "']").text();
                
                // Update modal text
                $("#userLocation").html(`<strong>Current location:</strong> ${countryName || "Unknown Location"}`);
        
                // Select the correct country
                $("#countrySelect").val(countryCode).change();
        
                // Fetch and display country details
                fetchCountryData(countryCode, lat, lon);
        
                // Show the country info modal automatically
                $("#countryModal").modal("show");
            } else {
                $("#userLocation").text("Could not retrieve country information.");
            }
        },
        error: function () {
            console.error("Error retrieving country information.");
            $("#userLocation").text("Error retrieving country information.");
            $("#error-message").text("Error retrieving country information. Please check your connection and try again.").fadeIn();

            setTimeout(() => {
                $("#error-message").fadeOut();
            }, 5000);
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
        url: "libs/php/getCountries.php",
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
// EVENT LISTENER FOR COUNTRY SELECTION
// ============================================================
$("#countrySelect").on("change", function () {
    let countryCode = $(this).val();
    let lat = $(this).find(":selected").data("lat");
    let lon = $(this).find(":selected").data("lon");
    let currencyCode = $(this).find(":selected").data("currency");

    if (countryCode) {
        map.setView([lat, lon], 6); // Change zoom level (6 is just an example)
        fetchCountryData(countryCode, lat, lon, currencyCode);
        highlightCountryBorder(countryCode);
        fetchPOIs(lat, lon);
    }
});

// ============================================================
// FETCH COUNTRY DATA BASED ON COUNTRY CODE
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
            $("#wikiLink").attr("href", `https://en.wikipedia.org/wiki/${data.name}`);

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
                console.error("Exchange rate data unavailable:", response.error);
                $("#exchangeRate").text("Exchange rate unavailable. Please try again.");
            }
        },
        error: function () {
            console.error("Error retrieving exchange rate.");
            $("#exchangeRate").text("Exchange rate unavailable. Please check your connection and try again.");
        }
    });
}

// ============================================================
// FETCH LATEST NEWS HEADLINES FROM getNews.php
// ============================================================
function fetchNews() {
    $.ajax({
        url: "libs/php/getNews.php",  // 🔹 Calls the PHP script
        method: "GET",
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

// Call `fetchNews()` when the News Modal opens
$('#newsModal').on('show.bs.modal', fetchNews);

// ============================================================
// RESET ZOOM BUTTON FUNCTIONALITY
// ============================================================
document.getElementById("resetZoomButtonModal").addEventListener("click", function () {
    map.setView([20, 0], 2); // Reset to the default view
    map.invalidateSize(); // Adjust the map size to ensure proper rendering
    $("#resetZoomModal").modal("hide"); // Close the modal
});

// ============================================================
// FETCH AND DISPLAY POIs
// ============================================================

var markers = L.markerClusterGroup();
map.addLayer(markers);

function fetchPOIs(lat, lon) {
    $.ajax({
        url: "libs/php/getPOIs.php",
        method: "GET",
        data: { lat: lat, lon: lon },
        dataType: "json",
        success: function (data) {
            console.log("Fetched POIs:", data); // Debugging

            markers.clearLayers(); // Clear old markers

            if (!data || data.length === 0) {
                console.warn("No POIs found for this location.");
                return;
            }

            data.forEach(poi => {
                if (poi.lat && poi.lon && poi.name) { // Check if required properties exist
                    let icon = L.ExtraMarkers.icon({
                        icon: 'fa-number', // Use a FontAwesome icon
                        number: poi.id, // Unique identifier
                        markerColor: 'blue',
                        shape: 'circle',
                        prefix: 'fa'
                    });

                    let marker = L.marker([poi.lat, poi.lon], { icon: icon })
                        .bindPopup(`<strong>${poi.name}</strong><br><a href='${poi.wikipedia}' target='_blank'>More info...</a>`);

                    markers.addLayer(marker); // Add marker to cluster group
                } else {
                    console.warn(`POI missing essential data: ${JSON.stringify(poi)}`);
                }
            });

            map.addLayer(markers); // Ensure markers are displayed
        },
        error: function () {
            console.error("Failed to fetch POIs.");
            alert("Failed to load Points of Interest. Please try again later.");
        }
    });
}

// Ensure POIs are fetched when a country is selected
loadCountryBorders();
loadCountries();