// ============================================================
// INITIALIZE LEAFLET MAP
// ============================================================
var map = L.map('map').setView([20, 0], 2); 

// Add OpenStreetMap tile layer
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Adjust map size on window resize
window.addEventListener("resize", function () {
    map.invalidateSize();
});

var markers = L.markerClusterGroup();
map.addLayer(markers);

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
var countryBorders;

// Load GeoJSON file containing country borders
$.getJSON("libs/json/countryBorders.geo.json", function (data) {
    countryBorders = data;
    console.log("Country borders loaded.");
});


// ============================================================
// GET USER LOCATION AND UPDATE MAP
// ============================================================
function getUserLocation() {
    $("#loading").show();  // Show spinner

    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            function (position) {
                let userLat = position.coords.latitude;
                let userLon = position.coords.longitude;

                console.log("User Location:", userLat, userLon);

                setTimeout(() => {
                    map.setView([userLat, userLon], 6);
                    map.invalidateSize();
                    $("#loading").hide(); // Hide spinner
                }, 500);

                getCountryFromCoords(userLat, userLon);
            },
            function (error) {
                $("#loading").hide();  // Hide spinner on failure
                $("#error-message").text("Geolocation failed: " + error.message).fadeIn();

                setTimeout(() => {
                    $("#error-message").fadeOut();
                }, 5000); // Hide error message after 5 seconds
            }
        );
    } else {
        $("#loading").hide();
        $("#error-message").text("Geolocation is not supported by this browser.").fadeIn();

        setTimeout(() => {
            $("#error-message").fadeOut();
        }, 5000);
    }
}

// ============================================================
// REVERSE GEOCODING TO GET COUNTRY FROM COORDINATES
// ============================================================
function getCountryFromCoords(lat, lon) {
    $.ajax({
        url: "libs/php/getCountryByCoords.php",
        method: "GET",
        dataType: "json",
        data: { lat: lat, lon: lon },
        success: function (response) {
            if (response.success) {
                let countryCode = response.countryCode;
                $("#countrySelect").val(countryCode).change(); // Select country in dropdown & trigger change event
            } else {
                console.error("Failed to fetch country from coordinates:", response.error);
            }
        },
        error: function () {
            console.error("Error retrieving country information.");
        }
    });
}

// ============================================================
// HIGHLIGHT COUNTRY BORDER ON MAP
// ============================================================
function highlightCountryBorder(countryCode) {
    if (!countryBorders) {
        console.warn("Country borders not loaded yet.");
        return;
    }

    // Clear previous border
    countryBorderLayer.clearLayers();

    // Find the matching country in GeoJSON
    let countryData = countryBorders.features.find(feature => feature.properties.iso_a2 === countryCode);

    if (countryData) {
        countryBorderLayer.addData(countryData); // Adds new border
        map.fitBounds(L.geoJSON(countryData).getBounds()); // Adjusts map to fit border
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

            console.log("Countries loaded. Now fetching user location...");
            getUserLocation();
        },
        error: function () {
            console.error("Failed to fetch country list.");
        }
    });
}

loadCountries();

// ============================================================
// EVENT LISTENER FOR COUNTRY SELECTION
// ============================================================
$("#countrySelect").on("change", function () {
    let countryCode = $(this).val();
    let lat = $(this).find(":selected").data("lat");
    let lon = $(this).find(":selected").data("lon");
    let currencyCode = $(this).find(":selected").data("currency");

    if (countryCode) {
        // Zoom into the selected country by setting the view
        map.setView([lat, lon], 6); // Change zoom level (6 is just an example)

        // Fetch country data and highlights border
        fetchCountryData(countryCode, lat, lon, currencyCode);
        highlightCountryBorder(countryCode);
    }
});

// Load user location and countries
getUserLocation();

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
                $("#weather").text("Weather data unavailable");
            }
        },
        error: function () {
            $("#weather").text("Weather data unavailable");
        }
    });
}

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
                $("#exchangeRate").text("Exchange rate unavailable");
            }
        },
        error: function () {
            $("#exchangeRate").text("Exchange rate unavailable");
        }
    });
}

// ============================================================
// FETCH AND DISPLAY POIs
// ============================================================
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
                let icon = getPOIIcon(poi.type);
                let marker = L.marker([poi.lat, poi.lon], { icon: icon })
                    .bindPopup(`<strong>${poi.name}</strong><br><a href='${poi.wikipedia}' target='_blank'>More info</a>`)
                    .on('mouseover', function () { this.openPopup(); })
                    .on('mouseout', function () { this.closePopup(); });

                markers.addLayer(marker);
            });

            map.addLayer(markers);
            map.fitBounds(markers.getBounds());
        },
        error: function () {
            console.error("Failed to fetch POIs");
        }
    });
}


// ============================================================
// CUSTOM ICONS FOR POIs
// ============================================================
function getPOIIcon(type) {
    let iconUrl;
    switch (type) {
        case "city": iconUrl = "libs/css/images/city.png"; break;
        case "mountain": iconUrl = "libs/css/images/mountain.png"; break;
        case "landmark": iconUrl = "libs/css/images/landmark.png"; break;
        case "airport": iconUrl = "libs/css/images/airport.png"; break;
        case "park": iconUrl = "libs/css/images/park.png"; break;
        default: iconUrl = "libs/css/images/default.png";
    }
    return L.icon({
        iconUrl: iconUrl,
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -30]
    });
}

// Ensure POIs are fetched when a country is selected
$("#countrySelect").on("change", function () {
    let lat = $(this).find(":selected").data("lat");
    let lon = $(this).find(":selected").data("lon");
    fetchPOIs(lat, lon);
});

// Load user location and countries
loadCountries();
