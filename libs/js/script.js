$('#submitE').click(function () {

    $.ajax({
        url: "libs/php/earthquakeAPI.php",
        type: 'POST',
        dataType: 'json',
        data: {
            north: $('#northInputE').val(),
            south: $('#southInputE').val(),
            east: $('#eastInputE').val(),
            west: $('#westInputE').val()
        },
        success: function (result) {

            console.log(JSON.stringify(result));

            if (result.status.name == "ok") {

                $('#rowOneHeadingE').html('Date and Time:');
                $('#rowTwoHeadingE').html('Depth:');
                $('#rowThreeHeadingE').html('Magnitude:');
                $('#rowFourHeadingE').html('Longitude:');
                $('#rowFiveHeadingE').html('Latitude:');
                $('#rowOneResultE').html(result['data'][0]['datetime']);
                $('#rowTwoResultE').html(result['data'][0]['depth']);
                $('#rowThreeResultE').html(result['data'][0]['magnitude']);
                $('#rowFourResultE').html(result['data'][0]['lng']);
                $('#rowFiveResultE').html(result['data'][0]['lat']);
            }

        },
        error: function (jqXHR, textStatus, errorThrown) {
            console.log(jqXHR);
            console.log(textStatus);
            console.log(errorThrown);
        }
    });

});

$('#submitW').click(function () {

    $.ajax({
        url: "libs/php/weatherAPI.php",
        type: 'POST',
        dataType: 'json',
        data: {
            north: $('#northInputW').val(),
            south: $('#southInputW').val(),
            east: $('#eastInputW').val(),
            west: $('#westInputW').val()
        },
        success: function (result) {

            console.log(JSON.stringify(result));

            if (result.status.name == "ok") {

                $('#rowOneHeadingW').html('Date and Time:');
                $('#rowTwoHeadingW').html('Temperature:');
                $('#rowThreeHeadingW').html('Clouds:');
                $('#rowFourHeadingW').html('Wind Speed:');
                $('#rowFiveHeadingW').html('Wind Direction:');
                $('#rowOneResultW').html(result['data'][0]['datetime']);
                $('#rowTwoResultW').html(result['data'][0]['temperature']);
                $('#rowThreeResultW').html(result['data'][0]['clouds']);
                $('#rowFourResultW').html(result['data'][0]['windSpeed']);
                $('#rowFiveResultW').html(result['data'][0]['windDirection']);
            }

        },
        error: function (jqXHR, textStatus, errorThrown) {
            console.log(jqXHR);
            console.log(textStatus);
            console.log(errorThrown);
        }
    });

});

$('#submitT').click(function () {

    $.ajax({
        url: "libs/php/timezoneAPI.php",
        type: 'POST',
        dataType: 'json',
        data: {
            lat: $('#latInputT').val(),
            lng: $('#lngInputT').val()
        },
        success: function (result) {

            console.log(JSON.stringify(result));

            if (result.status.name == "ok") {

                $('#rowOneHeadingT').html('Country Name:');
                $('#rowTwoHeadingT').html('Country Code:');
                $('#rowThreeHeadingT').html('Sunrise:');
                $('#rowFourHeadingT').html('Sunset:');
                $('#rowFiveHeadingT').html('GMT Offset:');
                $('#rowSixHeadingT').html("DST Offset")
                $('#rowOneResultT').html(result['data'][0]['countryName']);
                $('#rowTwoResultT').html(result['data'][0]['countryCode']);
                $('#rowThreeResultT').html(result['data'][0]['sunrise']);
                $('#rowFourResultT').html(result['data'][0]['sunset']);
                $('#rowFiveResultT').html(result['data'][0]['gmtOffset']);
                $('#rowSixResultT').html(result['data'][0]['dstOffset']);
            }

        },
        error: function (jqXHR, textStatus, errorThrown) {
            console.log(jqXHR);
            console.log(textStatus);
            console.log(errorThrown);
        }
    });

});