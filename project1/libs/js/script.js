// ============================================================
// INITIALIZE LEAFLET MAP WITH LAYER CONTROL
// ============================================================
// tell Leaflet where to find its default shadow
L.Icon.Default.mergeOptions({
  shadowUrl: 'img/marker-shadow.png'
});

const extraIcons = {
    city:     L.ExtraMarkers.icon({ prefix: 'fa', icon: 'fa-city',       markerColor: 'green',  shape: 'circle' }),
    landmark: L.ExtraMarkers.icon({ prefix: 'fa', icon: 'fa-landmark',   markerColor: 'orange', shape: 'star'   }),
    //park:     L.ExtraMarkers.icon({ prefix: 'fa', icon: 'fa-tree',       markerColor: 'darkgreen', shape: 'circle' }),
    //river:    L.ExtraMarkers.icon({ prefix: 'fa', icon: 'fa-water',      markerColor: 'cadetblue', shape: 'circle' }),
    mountain: L.ExtraMarkers.icon({ prefix: 'fa', icon: 'fa-mountain',   markerColor: 'beige',    shape: 'square' }),
    airport:  L.ExtraMarkers.icon({ prefix: 'fa', icon: 'fa-plane',      markerColor: 'blue',     shape: 'circle' }),
    default:  L.ExtraMarkers.icon({ prefix: 'fa', icon: 'fa-map-marker-alt', markerColor: 'gray',  shape: 'circle' })
  };

// near the top alongside your other globals
const poiClusters = {
    Cities: L.markerClusterGroup(),
    Landmarks: L.markerClusterGroup(),
    //Parks: L.markerClusterGroup(),
    //Rivers: L.markerClusterGroup(),
    Mountains: L.markerClusterGroup(),
    Airports: L.markerClusterGroup(),
    "Other POIs": L.markerClusterGroup()   // fallback
  };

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
L.control.layers(
    {
    'OpenStreetMap': tileLayers.osm,
    'Dark': tileLayers.dark,
    'Satellite': tileLayers.satellite
}, poiClusters ).addTo(map);

Object.values(poiClusters).forEach(layer => layer.addTo(map));

// Add a Leaflet EasyButton that shows the country info modal
L.easyButton('fa-info-circle', function () {
    // Optional: Check if a country has been selected before showing the modal
    const selectedCountry = $("#countrySelect").val();
    if (!selectedCountry) {
        alert('Please select a country first!');
        return;
    }
    $('#countryModal').modal('show');
}).addTo(map);

// Add Leaflet EasyButtons for each modal (as before)
L.easyButton('fa-cloud-sun', function () {
    // Open the weather modal when the button is clicked
    $('#weatherModal').modal('show');
}).addTo(map);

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
  // when the user clicks the button, reset the _correct_ fields…
  $('#fromAmount').val(1);
  //$('#toCurrency').empty();
  $('#toAmount').val('');
  // then show the modal (which will also call loadCurrencies on show)
  $('#currencyConverterModal').modal('show');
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

// ======================================================================
// 1) Configure your defaults – make sure this runs before you ever call
//    formatDate() or formatNumber()
// ======================================================================

// numeral.js (after loading the core + locale files)
numeral.locale('en-gb');

// ======================================================================
// 2) Two little helpers
// ======================================================================

/**
 * Always format a date as DD MMM YYYY (e.g. "01 Jan 2025"), no time/TZ.
 * @param {string|Date} dateInput  ISO string or Date object
 * @return {string}
 */
function formatDate(dateInput) {
    const d = dateInput instanceof Date
              ? dateInput
              : new Date(dateInput);
    return d.toLocaleDateString('en-GB', {
      day:   '2-digit',
      month: 'short',
      year:  'numeric'
    });
  }


/**
 * Turn a number into a locale‑aware string.
 *
 * @param  {number} value        e.g. 1234567.89
 * @param  {string} [fmt='0,0']  numeral.js format, e.g. "0,0.00" or "$0,0.00"
 * @return {string}              formatted number
 */
function formatNumber(value, fmt = '0,0') {
  return numeral(value).format(fmt);
}


// ============================================================
// DISPLAY CURRENCY
// ============================================================

const FIXED_FROM = 'USD';
let currenciesLoaded = false;

// 1) Preload currencies the first time the modal opens
$('#currencyConverterModal').on('show.bs.modal', function () {
  // reset the USD‐input
  $('#fromAmount').val(1);

  // init logic, either first‐time load or just doInit()
  const doInit = () => {
    // 2) Set the dropdown to the selected country’s currency (or fallback)
    const countryCurr = $('#countrySelect option:selected')
                          .data('currency') || FIXED_FROM;
    $('#toCurrency').val(countryCurr);

    // 3) And immediately do one conversion
    triggerLiveConversion();
  };

  if (!currenciesLoaded) {
    // first time: fetch the full list, then init
    loadCurrencies().done(() => {
      currenciesLoaded = true;
      doInit();
    });
  } else {
    // subsequent opens: just init
    doInit();
  }
});

// 4) If the user changes the country while the modal is open, update & recalc
$('#countrySelect').on('change', () => {
  if ($('#currencyConverterModal').hasClass('show')) {
    const newCurr = $('#countrySelect option:selected')
                      .data('currency') || FIXED_FROM;
    $('#toCurrency').val(newCurr);
    triggerLiveConversion();
  }
});

// 5) Recalc on any change of the USD-input
$('#fromAmount').on('input', triggerLiveConversion);

// 6) Recalc on any change of the "Convert to" dropdown
$('#toCurrency').on('change', triggerLiveConversion);

// --------------------------------------------------
// your AJAX helpers (unchanged from before)
// --------------------------------------------------

function loadCurrencies() {
  return $.ajax({
    url: 'libs/php/getCurrencies.php',
    dataType: 'json'
  }).done(data => {
    const sel = $('#toCurrency').empty();
    // optional placeholder:
    sel.append($('<option disabled>').text('Select currency'));
    data.forEach(c =>
      sel.append($('<option>').val(c).text(c))
    );
  });
}

function triggerLiveConversion() {
  const to  = $('#toCurrency').val();
  const amt = parseFloat($('#fromAmount').val());
  if (!to || isNaN(amt) || amt <= 0) {
    $('#toAmount').val('');
    return;
  }

  // → if the user has selected USD → USD, just echo it
  if (to === FIXED_FROM) {
    $('#toAmount').val(amt.toFixed(2));
    return;
  }

  // → otherwise, do the real call
  $.ajax({
    url:    'libs/php/convertCurrency.php',
    method: 'POST',         // make sure PHP sees your params in $_POST
    dataType: 'json',
    data: {
      fromCurrency: FIXED_FROM,
      toCurrency:   to,
      amount:       amt
    },
    success(resp) {
      if (resp.success) {
        $('#toAmount').val(resp.convertedAmount.toFixed(2));
      } else {
        console.error('Conversion error:', resp.error);
        $('#toAmount').val('Error');
      }
    },
    error(jqXHR, status, err) {
      console.error('AJAX failed:', status, err);
      console.error('Server said:', jqXHR.responseText);
      $('#toAmount').val('Network error');
    }
  });
}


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
// LOAD A SINGLE COUNTRY BORDER BY CODE
// ============================================================
function loadCountryBorder(countryCode) {
  // returns a jQuery Promise that resolves to the GeoJSON feature
  return $.getJSON("libs/php/getCountryBorders.php", { code: countryCode })
           .fail((jqXHR, textStatus, errorThrown) => {
             console.error(
               "Error loading border for",
               countryCode,
               textStatus,
               errorThrown
             );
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
  // Clear any old border
  countryBorderLayer.clearLayers();

  // Fetch *only* the selected country’s feature
  $.getJSON('libs/php/getCountryBorders.php', { code: countryCode })
    .done(feature => {
      // Add it to the layer and zoom to its bounds
      countryBorderLayer.addData(feature);
      map.fitBounds(countryBorderLayer.getBounds());
    })
    .fail((xhr, status, err) => {
      console.error('Error loading border for', countryCode, status, err);
    });
}

// ============================================================
// FETCH AND POPULATE COUNTRY LIST
// ============================================================

function loadCountries() {
    $.ajax({
        url: "libs/php/getCountries.php",
        method: "GET",
        dataType: "json",
        success: function(response) {
          if (!response.success) {
            console.error(response.error);
            return;
          }
          // grab the array
          const countries = response.countries;
          countries.sort((a,b)=>a.name.localeCompare(b.name));
          countries.forEach(c => {
            $("#countrySelect").append(
              `<option value="${c.code}">${c.name}</option>`
            );
          });
          $("#preloader").fadeOut("slow");
          getUserLocation();
        }
    });
}

// ============================================================
// Event listener for country selection
// ============================================================


// ============================================================
// Helper function to fetch country data (same as before)
// ============================================================
function fetchCountryData(code) {
  $.ajax({
    url: "libs/php/getCountryDetails.php",
    data: { countryCode: code },
    dataType: "json"
  })
  .done(data => {
    if (data.error) {
      console.error(data.error);
      return;
    }

    // — Populate your UI —
    $('#capital').text(data.capital);
    $('#continent').text(data.region);
    $('#population').text(Number(data.population).toLocaleString());
    $('#currency').text(data.currency);
    $('#wikiLink').attr(
      'href',
      `https://en.wikipedia.org/wiki/${encodeURIComponent(data.name)}`
    );

    // — Center the map & fetch related data —
    const lat = parseFloat(data.lat);
    const lon = parseFloat(data.lon);

    // ←— stash lat/lon **and** the currency code on the <option>
    $('#countrySelect option[value="' + code + '"]')
      .data('lat',      lat)
      .data('lon',      lon)
      .data('currency', data.currencyCode || '');

    if (isFinite(lat) && isFinite(lon)) {
      map.setView([lat, lon], 6);
      fetchWeather(lat, lon);
      highlightCountryBorder(code);
      fetchPOIsForCountry(code);
    } else {
      console.warn("No valid lat/lon for", code);
    }

    // — Now do the exchange rate, using the ISO code from the PHP response —
    if (data.currencyCode) {
      fetchExchangeRate(data.currencyCode);
    } else {
      $("#exchangeRate").text("N/A");
      console.warn("No currencyCode returned for", code);
    }

    // — Finally, show the modal —
    //$('#countryModal').modal('show');

  })
  .fail(() => {
    console.error("Failed to fetch country data.");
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

// ordinal helper (23→23rd, etc)
function ordinal(day) {
    const s = ["th","st","nd","rd"], v = day % 100;
    return day + (s[(v-20)%10] || s[v] || s[0]);
  }
  
  $('#weatherModal').on('show.bs.modal', function () {
    // 1) Header
    const countryName = $('#countrySelect option:selected').text().trim();
    const capitalCity = $('#capital').text().trim();
    $('#weatherLocation').text(`${capitalCity}, ${countryName}`);
  
    // 2) Coordinates
    const lat = $('#countrySelect option:selected').data('lat');
    const lon = $('#countrySelect option:selected').data('lon');
  
    // 3) Fetch from our new PHP endpoint
    $.getJSON('libs/php/getWeatherForecast.php', { lat, lon })
      .done(resp => {
        if (!resp.success) {
          console.error("Weather forecast error:", resp.error);
          return;
        }
  
        // ─── TODAY ────────────────────────────────────────────────
        const today = resp.days[0];
        $('#todayDesc').text(today.text);
        $('#todayIcon').attr('src', 'https:' + today.icon);
        $('#todayHigh').text(`${Math.round(today.max_temp)}°C`);
        $('#todayLow').text(`↓${Math.round(today.min_temp)}°C`);
  
        // ─── NEXT TWO DAYS ────────────────────────────────────────
        resp.days.slice(1, 3).forEach((d, i) => {
          const date = new Date(d.date);
          const dayName = date.toLocaleDateString('en-GB',{ weekday:'short' })
                         + ' ' + ordinal(date.getDate());
  
          $(`#day${i+1}Name`).text(dayName);
          $(`#day${i+1}Icon`).attr('src', 'https:' + d.icon);
          $(`#day${i+1}High`).text(`${Math.round(d.max_temp)}°C`);
          $(`#day${i+1}Low`).text(`↓${Math.round(d.min_temp)}°C`);
        });
  
        // ─── FOOTER TIMESTAMP ──────────────────────────────────────
        const now = new Date();
        $('#weatherUpdated').text(
          now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
          + ', '
          + now.toLocaleDateString('en-GB',{day:'numeric',month:'short'})
        );
      })
      .fail((_, __, err) => {
        console.error("Error retrieving weather forecast:", err);
      });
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

// ============================================================
// FUNCTION TO FETCH POIs FOR SELECTED COUNTRY
// ============================================================
function fetchPOIsForCountry(countryCode) {
  console.log("🔍 fetching POIs for", countryCode);
  // clear out old clusters
  Object.values(poiClusters).forEach(layer => layer.clearLayers());

  $.getJSON(`libs/php/getPOIs.php?country=${countryCode}`, function(pois) {
    const typeMap = {
      city:     'Cities',
      landmark: 'Landmarks',
      park:     'Parks',
      river:    'Rivers',
      mountain: 'Mountains',
      airport:  'Airports'
    };

    pois.forEach(poi => {
      // 1) coerce to numbers
      const lat = parseFloat(poi.lat);
      const lon = parseFloat(poi.lon);

      // 2) guard: skip invalid coords
      if (isNaN(lat) || isNaN(lon)) {
        console.warn('Skipping POI with bad coords:', poi);
        return;
      }

      // 3) pick cluster & icon
      const key     = typeMap[poi.type] || 'Other POIs';
      const cluster = poiClusters[key];
      const icon    = extraIcons[poi.type] || extraIcons.default;

      // 4) now safe to build your marker
      const marker = L.marker([lat, lon], { icon });

      // 5) bind your popup/tooltip as before
      marker.bindPopup(`<strong>${poi.name}</strong>`);
      if (poi.wikipedia) {
        marker.bindPopup(
          `<strong>${poi.name}</strong><br>` +
          `<a href="${poi.wikipedia}" target="_blank">More info</a>`
        );
      }
      //marker.bindTooltip(poi.name, { permanent: true, direction: 'top' });

      // 6) add to its cluster
      cluster.addLayer(marker);
    });
  });
}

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
      data: { countryCode },
      dataType: 'json',
      success: function(data) {
        const gdp    = data['GDP (current US$)'];
        const unempl = data['Unemployment Rate (%)'];
        const xps    = data['Exports of Goods and Services (current US$)'];
        const imps   = data['Imports of Goods and Services (current US$)'];
  
        // formatNumber(value, formatString)
        $('#gdp').text(
          `${formatNumber(gdp.value, '0,0.00a')} (${gdp.year})`
        );
        $('#unemploymentRate').text(
          // note: if your percent is 4.11 you can do '0.00%' by dividing by 100
          `${formatNumber(unempl.value / 100, '0.00%')} (${unempl.year})`
        );
        $('#exports').text(
          `${formatNumber(xps.value, '0,0.00a')} (${xps.year})`
        );
        $('#imports').text(
          `${formatNumber(imps.value, '0,0.00a')} (${imps.year})`
        );
  
        renderEconomicChart({ gdp, unempl, xps, imps });
        $('#economicModal').modal('show');
      },
      error: function() {
        console.error('Error fetching economic data');
        alert('Could not fetch economic data. Please try again later.');
      }
    });
  }

  function renderEconomicChart({ gdp, unempl, xps, imps }) {
    // Destroy old chart if present
    if (window.myChart) window.myChart.destroy();
  
    // Grab the canvas context
    const ctx = document.getElementById('economicChartCanvas').getContext('2d');
  
    // Create new chart
    window.myChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['GDP', 'Unemployment Rate', 'Exports', 'Imports'],
        datasets: [{
          label: 'Economic Overview',
          data: [
            +gdp.value,
            +unempl.value,
            +xps.value,
            +imps.value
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
      },
      options: {
        maintainAspectRatio: false, // let the canvas height dictate the chart height
        scales: {
          y: {
            ticks: {
              callback: value => numeral(value).format('0,0.00a')
            }
          }
        },
        plugins: {
          legend: { position: 'top' }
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

function fetchHolidays() {
  const selectedCountry = $("#countrySelect").val();
  $.ajax({
    url: "libs/php/getPublicHolidays.php",
    method: "GET",
    data: { query: selectedCountry },
    dataType: "json",
    success(response) {
      if (response.status === "ok" && response.holidays.length) {
        // Extract the year from the first holiday
        const firstDate = new Date(response.holidays[0].date);
        const year = firstDate.getFullYear();

        // Set the modal title
        $("#holidaysModalLabel").text(`Public Holidays ${year}`);

        // Build the list without the year in each entry
        let html = "";
        response.holidays.forEach(h => {
          const d = new Date(h.date);
          // format day + short month, e.g. "25 Dec"
          const dayMonth = d.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short'
          });
          html += `
            <div class="holiday-item mb-3">
              <h6>${dayMonth}</h6>
              <p>${h.localName} (${h.name})</p>
            </div>`;
        });
        $("#holidaysContent").html(html);
      } else {
        $("#holidaysContent").html("<p>No public holidays data available.</p>");
      }
    },
    error() {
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

// Once the DOM is ready, fetch & populate the dropdown
$(function(){
  loadCountries();

  // only one change-listener from here on out:
  $("#countrySelect")
    .off("change")         // nuke any existing handlers
    .on("change", function() {
      const code = this.value;
      if (!code) return;
      localStorage.setItem("selectedCountry", code);
      fetchCountryData(code);
    });
});