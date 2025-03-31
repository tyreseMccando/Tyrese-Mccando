// ============================================================
// INITIALIZE LEAFLET MAP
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

// Adding EasyButton to trigger POI search modal
L.easyButton('<i class="fas fa-search-location"></i>', function() {
    $('#poiModal').modal('show');  // Show the POI search modal when clicked
}).addTo(map);

L.easyButton('fa-star', function () {
    $('#favoritesModal').modal('show');
    renderFavorites();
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
        // Save the selected country code
        localStorage.setItem("selectedCountry", countryCode);

        map.setView([lat, lon], 6); // Change zoom level (6 is just an example)
        fetchCountryData(countryCode, lat, lon, currencyCode);
        highlightCountryBorder(countryCode);
        fetchPOIsForCountry(countryCode)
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
// Initialize the marker cluster layer globally (only once)
var markersLayer = L.markerClusterGroup().addTo(map);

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

        console.log("POIs marked on the map with custom icons.");
    }).fail(function () {
        console.error("Error fetching POIs from getPOIs.php.");
    });
}
/* SHOULD BE REMOVED
// Ensure POIs are fetched when a country is selected
$('#countryDropdown').change(function () {
    var selectedCountry = $(this).val();  // Get selected country code
    fetchPOIsForCountry(selectedCountry);
});
*/

// Ensure POIs are fetched when a country is selected
loadCountryBorders();
loadCountries();

// Initialize a variable to hold references to POI markers on the map
let poiMarkers = [];
let poiMapInstance = null;
let currentPOIs = [];  // Array to hold the current POIs for easy reference

// Function to fetch POIs for a given country
function fetchPOIs(countryCode) {
    const url = `libs/php/getPOIs.php?country=${countryCode}`;

    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                console.error(data.error);
                return;
            }

            // Store the POIs and display them
            currentPOIs = data;
            displayPOIResults(data);
            displayPOIsOnMap(data);
        })
        .catch(err => console.error('Error fetching POIs:', err));
}

function renderFavorites() {
    const list = document.getElementById("favoritesList");
    list.innerHTML = "";

    const favorites = JSON.parse(localStorage.getItem("favorites")) || [];

    if (favorites.length === 0) {
        list.innerHTML = "<li class='list-group-item'>No favorites saved yet.</li>";
        return;
    }

    favorites.forEach((poi, index) => {
        const li = document.createElement("li");
        li.classList.add("list-group-item", "d-flex", "justify-content-between", "align-items-center");

        const text = document.createElement("span");
        text.textContent = poi.name;

        const btnGroup = document.createElement("div");
        btnGroup.classList.add("d-flex", "gap-2");

        // Go button
        const goBtn = document.createElement("button");
        goBtn.classList.add("btn", "btn-sm", "btn-primary");
        goBtn.textContent = "Go";
        goBtn.addEventListener("click", () => {
            $('#favoritesModal').modal('hide');
            map.setView([poi.lat, poi.lon], 15);
            L.popup()
              .setLatLng([poi.lat, poi.lon])
              .setContent(`<b>${poi.name}</b>`)
              .openOn(map);
        });

        // Remove button
        const removeBtn = document.createElement("button");
        removeBtn.classList.add("btn", "btn-sm", "btn-danger");
        removeBtn.textContent = "Remove";
        removeBtn.addEventListener("click", () => {
            removeFromFavorites(index); // 🔻 See step 2
        });

        btnGroup.appendChild(goBtn);
        btnGroup.appendChild(removeBtn);

        li.appendChild(text);
        li.appendChild(btnGroup);
        list.appendChild(li);
    });
}

function removeFromFavorites(index) {
    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
    favorites.splice(index, 1); // Remove by index
    localStorage.setItem("favorites", JSON.stringify(favorites));
    renderFavorites(); // Refresh the list
}

// ============================================================
// SAVE POI TO FAVORITES
// ============================================================
function saveToFavorites(poi) {
    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

    if (!favorites.find(f => f.name === poi.name && f.lat === poi.lat && f.lon === poi.lon)) {
        favorites.push(poi);
        localStorage.setItem("favorites", JSON.stringify(favorites));
        alert("POI saved to favorites!");
    } else {
        alert("This POI is already in your favorites.");
    }
}

// ============================================================
// DISPLAY POI RESULTS IN MODAL
// ============================================================
// Function to display POI results in the modal
function displayPOIResults(data) {
    const poiResultsList = document.getElementById('poiResultsList');
    poiResultsList.innerHTML = '';

    data.forEach((poi, index) => {
        // Create a list item for each POI
        const li = document.createElement('li');
        li.classList.add('list-group-item', 'd-flex', 'justify-content-between', 'align-items-center');

        // Left side (POI name)
        const poiNameSpan = document.createElement('span');
        poiNameSpan.textContent = poi.name;

        // "Go" button
        const goButton = document.createElement('button');
        goButton.classList.add('btn', 'btn-sm', 'btn-primary');
        goButton.textContent = 'Go';

        goButton.addEventListener('click', () => {
            if (window.selectedPOIMarker) {
                map.removeLayer(window.selectedPOIMarker);
            }

            const lat = poi.latitude || poi.lat;
            const lng = poi.longitude || poi.lon;

            window.selectedPOIMarker = L.marker([lat, lng]).addTo(map);
            map.setView([lat, lng], 15);
            window.selectedPOIMarker.bindPopup(`<b>${poi.name}</b>`).openPopup();

            $('#poiModal').modal('hide');
        });

        // "Save" button
        const saveButton = document.createElement('button');
        saveButton.classList.add('btn', 'btn-sm', 'btn-warning', 'ms-2');
        saveButton.textContent = '⭐ Save';

        saveButton.addEventListener('click', () => {
            saveToFavorites(poi); // this function should be defined globally
        });

        // Button group container (optional layout helper)
        const buttonGroup = document.createElement('div');
        buttonGroup.classList.add('d-flex', 'gap-2');
        buttonGroup.appendChild(goButton);
        buttonGroup.appendChild(saveButton);

        // Final layout
        li.appendChild(poiNameSpan);
        li.appendChild(buttonGroup);
        poiResultsList.appendChild(li);
    });
}


// Function to display POIs on the map
function displayPOIsOnMap(data) {
    const poiMap = document.getElementById('poiMap');

    // Initialize an empty array to store the markers
    poiMarkers = [];

    // Display markers for POIs and store references in the poiMarkers array
    data.forEach((poi, index) => {
        const marker = L.marker([poi.lat, poi.lon])
            .addTo(poiMapInstance)
            .bindPopup(`<strong>${poi.name}</strong><br>Type: ${poi.type}<br><a href="${poi.wikipedia}" target="_blank">More Info</a>`);

        // Store the marker in the array
        poiMarkers.push(marker);
    });
}

// Function to zoom to a specific POI marker on the map
function zoomToPOIMarker(index) {
    const marker = poiMarkers[index];
    if (marker) {
        // Zoom to the marker's location and adjust the zoom level
        poiMapInstance.setView(marker.getLatLng(), 15);
        marker.openPopup(); // Open the popup for the clicked POI
    }
}

// Event listener for the country selection dropdown
document.getElementById('countrySelect').addEventListener('change', function() {
    const countryCode = this.value;
    if (countryCode) {
        fetchPOIs(countryCode);
    }
});

// Event listener for category buttons
const categoryButtons = document.querySelectorAll('.category-btn');
categoryButtons.forEach(button => {
    button.addEventListener('click', function() {
        const category = this.dataset.category;
        const searchTerm = document.getElementById('poiSearchInput').value;
        fetchPOIsByCategoryAndSearchTerm(category, searchTerm);
    });
});

// Function to fetch POIs based on category and search term
function fetchPOIsByCategoryAndSearchTerm(category, searchTerm) {
    const countryCode = document.getElementById('countrySelect').value;
    const url = `libs/php/getPOIs.php?country=${countryCode}&category=${category}&term=${searchTerm}`;

    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                console.error(data.error);
                return;
            }
            displayPOIResults(data);
            displayPOIsOnMap(data);
        })
        .catch(err => console.error('Error fetching POIs:', err));
}

document.getElementById('poiSearchBtn').addEventListener('click', () => {
    const searchTerm = document.getElementById('poiSearchInput').value;
    // Pass an empty string or a default category:
    localStorage.setItem("lastPOISearch", searchTerm);
    fetchPOIsByCategoryAndSearchTerm('', searchTerm);
});

document.getElementById('poiSearchInput').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const searchTerm = e.target.value;
      fetchPOIsByCategoryAndSearchTerm('', searchTerm);
    }
  });

// Debounce timer variable to delay search requests
let debounceTimer = null;

// Get the search input element
const poiSearchInput = document.getElementById('poiSearchInput');

// Listen for the Enter key press to trigger an immediate search
poiSearchInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        // Prevent any default actions (like form submission)
        e.preventDefault();
        // Clear any pending debounced search
        clearTimeout(debounceTimer);
        // Trigger search immediately (empty category or use a selected one if needed)
        const searchTerm = poiSearchInput.value;
        fetchPOIsByCategoryAndSearchTerm('', searchTerm);
    }
});

// Listen for input events to implement real-time search with debounce
poiSearchInput.addEventListener('input', function() {
    // Clear any existing debounce timer
    clearTimeout(debounceTimer);
    // Set a new debounce timer to wait 300ms after the user stops typing
    debounceTimer = setTimeout(() => {
        const searchTerm = poiSearchInput.value;
        localStorage.setItem("lastPOISearch", searchTerm);
        fetchPOIsByCategoryAndSearchTerm('', searchTerm);
    }, 300); // Adjust delay as needed
});

document.getElementById('mapStyleSelect').addEventListener('change', function () {
    const selected = this.value;

    if (tileLayers[selected]) {
        map.removeLayer(currentTileLayer);         // Remove current layer
        currentTileLayer = tileLayers[selected];   // Set new layer
        map.addLayer(currentTileLayer);            // Add it to the map
    }
});

const darkToggle = document.getElementById('darkModeToggle');

// Load saved preference
if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
    darkToggle.checked = true;
}

// Update preference on toggle
darkToggle.addEventListener('change', function () {
    const enabled = this.checked;
    document.body.classList.toggle('dark-mode', enabled);
    localStorage.setItem('darkMode', enabled);
});

let lastSearch = localStorage.getItem("lastPOISearch");
if (lastSearch) {
    document.getElementById("poiSearchInput").value = lastSearch;
}
