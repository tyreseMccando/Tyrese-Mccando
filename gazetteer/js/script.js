// API Key for OpenCage Geocoding (Replace with your actual key)
const OPEN_CAGE_API_KEY = "2224462e13d54134bebdc54f1383956e";
const GEONAMES_USERNAME = "tyresejm03"; // Define the GeoNames username

// Initialize the map
let map = L.map('map').setView([20, 0], 2);
let borderLayer = null; // Store country borders

// Load map tiles from OpenStreetMap
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Populate country dropdown from RestCountries API
fetch('https://restcountries.com/v3.1/all')
    .then(response => {
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        let select = document.getElementById('countrySelect');
        if (data && Array.isArray(data)) {
            // Sort countries alphabetically by their common name
            data.sort((a, b) => a.name.common.localeCompare(b.name.common));

            // Create and append option elements to the dropdown
            data.forEach(country => {
                let option = document.createElement('option');
                option.value = country.cca2; // ISO2 code
                option.textContent = country.name.common; // Display country name
                select.appendChild(option);
            });
        } else {
            console.error('API data is not in expected format', data);
        }
    })
    .catch(error => {
        console.error('Error fetching country list:', error);
    });

function detectUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(position => {
            let lat = position.coords.latitude;
            let lng = position.coords.longitude;

            // Center map on user's location
            map.setView([lat, lng], 6);
            L.marker([lat, lng]).addTo(map).bindPopup("Your location").openPopup();

            // Fetch country information using OpenCage API
            fetch(`https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=${OPEN_CAGE_API_KEY}`)
                .then(response => response.json())
                .then(data => {
                    let countryCode = data.results[0].components["ISO_3166-1_alpha-2"];
                    if (countryCode) {
                        document.getElementById('countrySelect').value = countryCode;
                        fetchCountryData(countryCode);
                        showCountryBorders(countryCode);
                    }
                })
                .catch(error => console.error('Error fetching user country:', error));
        }, error => {
            console.error('Geolocation error:', error);

            let isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
            
            if (error.code === error.PERMISSION_DENIED) {
                if (isSafari) {
                    alert("Safari may be blocking location access. Go to Safari Settings > Location and enable access.");
                } else {
                    alert("Location access denied. Please enable it in browser settings.");
                }
            } else if (error.code === error.POSITION_UNAVAILABLE) {
                alert("Location data is unavailable. Try again later.");
            } else if (error.code === error.TIMEOUT) {
                alert("Location request timed out. Please reload the page.");
            } else {
                alert("Geolocation failed. Make sure you are using HTTPS and have allowed location access.");
            }
        });
    } else {
        alert("Geolocation is not supported by your browser.");
    }
}

// Fetch country data and display it
function fetchCountryData(countryCode) {
    showLoader(); // Show loader before fetching

    fetch(`php/getCountryData.php?code=${countryCode}`)
        .then(response => response.json())
        .then(data => {
            document.getElementById('modalTitle').innerText = data.name;
            document.getElementById('capital').innerText = data.capital;
            document.getElementById('population').innerText = data.population.toLocaleString();
            document.getElementById('currency').innerText = data.currency;
            document.getElementById('exchangeRate').innerText = data.exchangeRate;
            document.getElementById('weather').innerText = data.weather;
            document.getElementById('wikiLink').href = data.wikipedia;

            // Show the modal
            new bootstrap.Modal(document.getElementById('countryModal')).show();
        })
        .catch(error => {
            document.getElementById('modalTitle').innerText = "Error";
            document.getElementById('capital').innerText = "Could not fetch data";
            console.error('Error fetching country data:', error);
        })
        .finally(() => hideLoader()); // Hide loader after fetch
}

// Show country borders on the map
function showCountryBorders(countryCode) {
    fetch(`https://restcountries.com/v3.1/alpha/${countryCode}`)
        .then(response => response.json())
        .then(data => {
            if (borderLayer) map.removeLayer(borderLayer); // Remove old border
            
            if (data[0].latlng) {
                let countryLatLng = data[0].latlng;
                map.setView(countryLatLng, 5);

                // Draw country border
                if (data[0].borders) {
                    borderLayer = L.geoJSON(data[0].borders).addTo(map);
                }
            }
        })
        .catch(error => console.error('Error fetching country borders:', error));
}

// Event listener for country selection
document.getElementById('countrySelect').addEventListener('change', function() {
    let countryCode = this.value;
    if (countryCode) {
        fetchCountryData(countryCode);
        showCountryBorders(countryCode);
    }
});

// Reset modal when closed
document.getElementById('countryModal').addEventListener('hidden.bs.modal', function () {
    document.getElementById('modalTitle').innerText = "";
    document.getElementById('capital').innerText = "";
    document.getElementById('population').innerText = "";
    document.getElementById('currency').innerText = "";
    document.getElementById('exchangeRate').innerText = "";
    document.getElementById('weather').innerText = "";
    document.getElementById('wikiLink').href = "#";
});

// Show Loader
function showLoader() {
    document.getElementById('loadingOverlay').style.visibility = "visible";
}

// Hide Loader
function hideLoader() {
    document.getElementById('loadingOverlay').style.visibility = "hidden";
}

// Function to fetch Points of Interest (POIs) and Earthquakes
function fetchGeonamesData(lat, lng, countryCode) {
    // Fetch Points of Interest (Wikipedia Places)
    fetch(`http://api.geonames.org/wikipediaSearchJSON?q=${countryCode}&maxRows=5&username=${GEONAMES_USERNAME}`)
        .then(response => response.json())
        .then(data => {
            data.geonames.forEach(place => {
                let marker = L.marker([place.lat, place.lng])
                    .bindPopup(`<b>${place.title}</b><br>${place.summary}<br><a href="${place.wikipediaUrl}" target="_blank">Read More</a>`);
                marker.addTo(map);
            });
        })
        .catch(error => console.error("Error fetching POIs:", error));

    // Fetch Earthquake Data
    fetch(`http://api.geonames.org/earthquakesJSON?north=${lat+5}&south=${lat-5}&east=${lng+5}&west=${lng-5}&username=${GEONAMES_USERNAME}`)
        .then(response => response.json())
        .then(data => {
            data.earthquakes.forEach(eq => {
                let eqMarker = L.circleMarker([eq.lat, eq.lng], {
                    color: "red",
                    radius: Math.log(eq.magnitude) * 4
                }).addTo(map)
                  .bindPopup(`<b>Magnitude: ${eq.magnitude}</b><br>Date: ${eq.datetime}`);
            });
        })
        .catch(error => console.error("Error fetching earthquakes:", error));
    }
    
// Call the function to detect the user's location
window.addEventListener('load', detectUserLocation);