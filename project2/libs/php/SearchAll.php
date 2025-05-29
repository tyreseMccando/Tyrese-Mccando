<?php

  // example use from browser
  // http://localhost/companydirectory/libs/php/searchAll.php?txt=<txt>

  // remove next two lines for production
  ini_set('display_errors', 'On');
  error_reporting(E_ALL);

  $executionStartTime = microtime(true);

  include("config.php");

  header('Content-Type: application/json; charset=UTF-8');

  $conn = new mysqli(
    $cd_host,
    $cd_user,
    $cd_password,
    $cd_dbname,
    $cd_port,
    $cd_socket
  );

  if (mysqli_connect_errno()) {
    $output['status']['code']        = "300";
    $output['status']['name']        = "failure";
    $output['status']['description'] = "database unavailable";
    $output['status']['returnedIn']  = (microtime(true) - $executionStartTime) / 1000 . " ms";
    $output['data']                  = [];
    mysqli_close($conn);
    echo json_encode($output);
    exit;
  }

  // Prepare search using LIKE on multiple fields
  $stmt = $conn->prepare("
    SELECT
      p.id,
      p.firstName,
      p.lastName,
      p.email,
      p.jobTitle,
      d.id   AS departmentID,
      d.name AS departmentName,
      l.id   AS locationID,
      l.name AS locationName
    FROM personnel p
    LEFT JOIN department d ON d.id = p.departmentID
    LEFT JOIN location   l ON l.id = p.locationID
    WHERE
      p.firstName   LIKE ? OR
      p.lastName    LIKE ? OR
      p.email       LIKE ? OR
      p.jobTitle    LIKE ? OR
      d.name        LIKE ? OR
      l.name        LIKE ?
    ORDER BY
      p.lastName  ASC,
      p.firstName ASC
  ");

  $likeText = '%' . $_REQUEST['txt'] . '%';
  $stmt->bind_param("ssssss",
    $likeText, $likeText,
    $likeText, $likeText,
    $likeText, $likeText
  );

  $stmt->execute();

  if (false === $stmt) {
    $output['status']['code']        = "400";
    $output['status']['name']        = "executed";
    $output['status']['description'] = "query failed";
    $output['data']                  = [];
    mysqli_close($conn);
    echo json_encode($output);
    exit;
  }

  $result = $stmt->get_result();
  $found  = [];

  while ($row = $result->fetch_assoc()) {
    $found[] = $row;
  }

  $output['status']['code']        = "200";
  $output['status']['name']        = "ok";
  $output['status']['description'] = "success";
  $output['status']['returnedIn']  = (microtime(true) - $executionStartTime) / 1000 . " ms";
  $output['data']['found']         = $found;

  mysqli_close($conn);
  echo json_encode($output);

?>
