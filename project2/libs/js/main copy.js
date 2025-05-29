$.ajaxSetup({ cache: false });

function loadDepartments(intoSelector, includeBlank) {
  $.getJSON('libs/php/getAllDepartments.php', function(result) {
    const $sel = $(intoSelector).empty();
    if (includeBlank) {
      $sel.append('<option value="">-- choose department --</option>');
    }
    $.each(result.data, function() {
      $sel.append(
        $('<option>', { value: this.id, text: this.name })
      );
    });
  });
}

function loadLocations(intoSelector, includeBlank) {
  $.getJSON('libs/php/getAllLocations.php', function(result) {
    const $sel = $(intoSelector).empty();
    if (includeBlank) {
      $sel.append('<option value="">-- choose location --</option>');
    }
    $.each(result.data, function() {
      $sel.append(
        $('<option>', { value: this.id, text: this.name })
      );
    });
  });
}

// Refresh button logic
$("#refreshBtn").click(function () {
  // always clear the search box when refreshing
  function clearSearch() { 
    $("#searchInp").val("");
  }

  if ($("#personnelBtn").hasClass("active")) {
    refreshPersonnelTable();
    clearSearch();
    $("#filterBtn").prop("disabled", false);
  }
  else if ($("#departmentsBtn").hasClass("active")) {
    refreshDepartmentTable();
    clearSearch();       
    $("#filterBtn").prop("disabled", false);   
  }
  else {
    refreshLocationTable();
    clearSearch();    
    $("#filterBtn").prop("disabled", false); 
  }
});


$("#filterBtn").click(function () {
  if (!$("#personnelBtn").hasClass("active")) return;
  // Optional: open a modal to apply filters
  $.ajax({
    url: "libs/php/getAllDepartments.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      const select = $("#filterDepartment").html('<option value="">All Departments</option>');
      $.each(result.data, function () {
        select.append(`<option value="${this.name}">${this.name}</option>`);
      });
    }
  });

  $.ajax({
    url: "libs/php/getAllLocations.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      const select = $("#filterLocation").html('<option value="">All Locations</option>');
      $.each(result.data, function () {
        select.append(`<option value="${this.name}">${this.name}</option>`);
      });
    }
  });

  $("#filterModal").modal("show");
});

// DELETE MODAL: Capture ID
$("#deletePersonnelModal").on("show.bs.modal", function (e) {
  let id = $(e.relatedTarget).data("id");
  $("#deletePersonnelID").val(id);
});

// CONFIRM DELETE
$("#confirmDeletePersonnelBtn").on("click", function () {
  let id = $("#deletePersonnelID").val();

  $.ajax({
    url: "libs/php/deletePersonnelByID.php",
    type: "POST",
    dataType: "json",
    data: { id: id },
    success: function (result) {
      if (result.status.code === "200") {
        $("#deletePersonnelModal").modal("hide");
        refreshPersonnelTable(); // ✅ force UI update
      } else {
        alert("Delete failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error while deleting employee.");
    }
  });
});

function refreshPersonnelTable() {
  $.ajax({
    url: "libs/php/getAll.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        // 1) grab the <tbody> element and clear it
        const tbody = document.getElementById('personnelTableBody');
        tbody.innerHTML = '';

        // 2) create a fragment to hold our new rows
        const frag = document.createDocumentFragment();

        // 3) loop over the data and build each <tr> + <td>
        result.data.forEach(person => {
          const tr = document.createElement('tr');

          // name cell
          const tdName = document.createElement('td');
          tdName.className = 'align-middle text-nowrap';
          tdName.textContent = `${person.lastName}, ${person.firstName}`;
          tr.appendChild(tdName);

          // department cell
          const tdDept = document.createElement('td');
          tdDept.className = 'align-middle text-nowrap d-none d-md-table-cell';
          tdDept.textContent = person.department;
          tr.appendChild(tdDept);

          // location cell
          const tdLoc = document.createElement('td');
          tdLoc.className = 'align-middle text-nowrap d-none d-md-table-cell';
          tdLoc.textContent = person.location;
          tr.appendChild(tdLoc);

          // email cell
          const tdEmail = document.createElement('td');
          tdEmail.className = 'align-middle text-nowrap d-none d-md-table-cell';
          tdEmail.textContent = person.email;
          tr.appendChild(tdEmail);

          // actions cell
          const tdActions = document.createElement('td');
          tdActions.className = 'text-end text-nowrap';
          tdActions.innerHTML = `
            <button type="button" class="btn btn-primary btn-sm"
                    data-bs-toggle="modal" data-bs-target="#editPersonnelModal"
                    data-id="${person.id}">
              <i class="fa-solid fa-pencil fa-fw"></i>
            </button>
            <button type="button" class="btn btn-primary btn-sm"
                    data-bs-toggle="modal" data-bs-target="#deletePersonnelModal"
                    data-id="${person.id}">
              <i class="fa-solid fa-trash fa-fw"></i>
            </button>
          `;
          tr.appendChild(tdActions);

          // append this row to the fragment
          frag.appendChild(tr);
        });

        // 4) append all rows to the table in one go
        tbody.appendChild(frag);
      } else {
        alert("Failed to load personnel data.");
      }
    },
    error: function () {
      alert("AJAX error loading personnel data.");
    }
  });
}

$("#editDepartmentModal").on("show.bs.modal", function (e) {
  const deptID = $(e.relatedTarget).data("id");

  $.ajax({
    url: "libs/php/getDepartmentByID.php",
    type: "POST",
    dataType: "json",
    data: { id: deptID },
    success: function (result) {
      if (result.status.code === "200") {
        const dept = result.data[0]; // ✅ FIXED: use flat array
        $("#editDepartmentID").val(dept.id);
        $("#editDepartmentName").val(dept.name);

        // Now get locations separately
        $.ajax({
          url: "libs/php/getAllLocations.php", // assumes this file exists
          type: "GET",
          dataType: "json",
          success: function (locResult) {
            if (locResult.status.code === "200") {
              const select = $("#editDepartmentLocation").html("");

              $.each(locResult.data, function () {
                select.append(
                  $("<option>", {
                    value: this.id,
                    text: this.name
                  })
                );
              });

              $("#editDepartmentLocation").val(dept.locationID);
            } else {
              alert("Could not load locations.");
            }
          },
          error: function () {
            alert("Error retrieving locations.");
          }
        });

      } else {
        alert("Failed to load department data.");
      }
    },
    error: function () {
      alert("AJAX error loading department.");
    }
  });
});

$("#editDepartmentForm").on("submit", function (e) {
  e.preventDefault();

  $.ajax({
    url: "libs/php/updateDepartment.php",
    type: "POST",
    dataType: "json",
    data: {
      id: $("#editDepartmentID").val(),
      name: $("#editDepartmentName").val(),
      locationID: $("#editDepartmentLocation").val()
    },
    success: function (result) {
      if (result.status.code === "200") {
        $("#editDepartmentModal").modal("hide");
        refreshDepartmentTable();
      } else {
        alert("Update failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error updating department.");
    }
  });
});

function refreshDepartmentTable() {
  $.ajax({
    url: "libs/php/getAllDepartments.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        const tableBody = $("#departmentTableBody");
        tableBody.html("");

        $.each(result.data, function (i, dept) {
          const row = `
            <tr>
              <td class="align-middle text-nowrap">${dept.name}</td>
              <td class="align-middle text-nowrap">${dept.locationName}</td>
              <td class="align-middle text-end text-nowrap">
                <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#editDepartmentModal" data-id="${dept.id}">
                  <i class="fa-solid fa-pencil fa-fw"></i>
                </button>
                <button type="button" class="btn btn-primary btn-sm deleteDepartmentBtn" data-id="${dept.id}" data-name="${dept.name}">
                  <i class="fa-solid fa-trash fa-fw"></i>
                </button>
              </td>
            </tr>
          `;
          tableBody.append(row);
        });
      } else {
        alert("Failed to load department data.");
      }
    },
    error: function () {
      alert("AJAX error loading departments.");
    }
  });
}

// Open modal and populate locations
$("#addDepartmentModal").on("show.bs.modal", function () {
  $("#addDepartmentLocation").html("");

  $.ajax({
    url: "libs/php/getAllLocations.php", // You may need to create this PHP file if it's not present
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        $.each(result.data, function () {
          $("#addDepartmentLocation").append(
            $("<option>", {
              value: this.id,
              text: this.name
            })
          );
        });
      } else {
        alert("Failed to load locations.");
      }
    },
    error: function () {
      alert("AJAX error loading locations.");
    }
  });
});

// Handle add department form submit
$("#addDepartmentForm").on("submit", function (e) {
  e.preventDefault();

  $.ajax({
    url: "libs/php/insertDepartment.php",
    type: "POST",
    dataType: "json",
    data: {
      name: $("#addDepartmentName").val(),
      locationID: $("#addDepartmentLocation").val()
    },
    success: function (result) {
      if (result.status.code === "200") {
        $("#addDepartmentModal").modal("hide");
        $("#addDepartmentForm")[0].reset();
        refreshDepartmentTable();
      } else {
        alert("Insert failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error inserting department.");
    }
  });
});

// 1) First step: on trash-icon click, check for dependencies
$(document).on("click", ".deleteDepartmentBtn", function() {
  const deptID = $(this).data("id");
  $.post("libs/php/checkDepartmentUse.php", { id: deptID }, function(resp) {
    if (resp.status.code !== "200") {
      return alert("Error checking dependencies");
    }
    const info = resp.data[0];
    if (info.personnelCount > 0) {
      // There are people—show the “cannot delete” modal
      $("#cantDeleteDeptName").text(info.departmentName);
      $("#personnelCount").text(info.personnelCount);
      $("#cantDeleteDepartmentModal").modal("show");
    } else {
      // Zero dependencies—show the “are you sure?” modal
      $("#areYouSureDeptName").text(info.departmentName);
      $("#deleteDepartmentID").val(deptID);
      $("#areYouSureDeleteDepartmentModal").modal("show");
    }
  }, "json");
});

// 2) Second step: only actually delete once they confirm
$("#deleteDepartmentForm").on("submit", function(e) {
  e.preventDefault();
  const id = $("#deleteDepartmentID").val();
  $.post("libs/php/deleteDepartmentByID.php", { id: id }, function(resp) {
    if (resp.status.code === "200") {
      $("#areYouSureDeleteDepartmentModal").modal("hide");
      refreshDepartmentTable();
    } else {
      alert("Delete failed: " + resp.status.description);
    }
  }, "json");
});


// Open modal — optional reset logic if needed
$("#addLocationModal").on("show.bs.modal", function () {
  $("#addLocationName").val("");
});

function refreshLocationTable() {
  $.ajax({
    url: "libs/php/getAllLocations.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        const tableBody = $("#locationTableBody");
        tableBody.html("");

        $.each(result.data, function (i, location) {
          const row = `
            <tr>
              <td class="align-middle text-nowrap">${location.name}</td>
              <td class="align-middle text-end text-nowrap">
                <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#editLocationModal" data-id="${location.id}">
                  <i class="fa-solid fa-pencil fa-fw"></i>
                </button>
                <button type="button" class="btn btn-primary btn-sm deleteLocationBtn" data-id="${location.id}" data-name="${location.name}">
                  <i class="fa-solid fa-trash fa-fw"></i>
                </button>
              </td>
            </tr>
          `;
          tableBody.append(row);
        });
      } else {
        alert("Failed to load locations.");
      }
    },
    error: function () {
      alert("AJAX error loading locations.");
    }
  });
}

// Open modal and populate location data
$("#editLocationModal").on("show.bs.modal", function (e) {
  const locationID = $(e.relatedTarget).data("id");

  $.ajax({
    url: "libs/php/getLocationByID.php", // You may need to create this
    type: "POST",
    dataType: "json",
    data: { id: locationID },
    success: function (result) {
      if (result.status.code === "200") {
        $("#editLocationID").val(result.data[0].id);
        $("#editLocationName").val(result.data[0].name);
      } else {
        alert("Failed to load location.");
      }
    },
    error: function () {
      alert("AJAX error loading location.");
    }
  });
});

// Handle submit for update
$("#editLocationForm").on("submit", function (e) {
  e.preventDefault();

  $.ajax({
    url: "libs/php/updateLocation.php", // 🔧 We’ll build this next
    type: "POST",
    dataType: "json",
    data: {
      id: $("#editLocationID").val(),
      name: $("#editLocationName").val()
    },
    success: function (result) {
      if (result.status.code === "200") {
        $("#editLocationModal").modal("hide");
        refreshLocationTable();
      } else {
        alert("Update failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error updating location.");
    }
  });
});

// Confirm delete logic
$("#confirmDeleteLocationBtn").on("click", function () {
  const id = $("#deleteLocationID").val();

  $.ajax({
    url: "libs/php/deleteLocationByID.php",
    type: "POST",
    dataType: "json",
    data: { id: id },
    success: function (result) {
      if (result.status.code === "200") {
        $("#deleteLocationModal").modal("hide");
        refreshLocationTable();
      } else {
        alert("Delete failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error while deleting location.");
    }
  });
});

$("#applyFilterBtn").click(function() {
  const dept = $("#filterDepartment").val().toLowerCase();
  const loc  = $("#filterLocation" ).val().toLowerCase();
  $("#filterModal").modal("hide");
  $("#personnelTableBody tr").each(function() {
    const rowDept = $(this).find("td:nth-child(2)").text().toLowerCase();
    const rowLoc  = $(this).find("td:nth-child(3)").text().toLowerCase();
    // show rows only if exactly one filter matches
    const show = dept
      ? (rowDept === dept)       // dept chosen ⇒ match dept only
      : loc
        ? (rowLoc === loc)       // loc chosen ⇒ match loc only
        : true;                  // neither chosen ⇒ show all
    $(this).toggle(show);
  });
});

$("#clearFilterBtn").click(function () {
  // Reset filter dropdowns
  $("#filterDepartment").val("");
  $("#filterLocation").val("");

  // Show all rows
  $("#personnelTableBody tr").show();

  // Optional: clear search input as well
  $("#searchInp").val("");

  $("#filterModal").modal("hide");
});

// ------------ DELETE PERSONNEL ------------
// DELETE PERSONNEL MODAL
$(document).on('show.bs.modal', '#deletePersonnelModal', function(e) {
  const id = $(e.relatedTarget).data('id');
  $('#deletePersonnelID').val(id);
  $('#deletePersonnelName').text('Loading…');

  $.ajax({
    url: 'libs/php/getPersonnelByID.php',
    type: 'POST',
    dataType: 'json',
    data: { id },
    success(result) {
      console.log('getPersonnelByID:', result);
      const code = Number(result.status.code);
      const person = result.data.personnel?.[0];
      if (code === 200 && person) {
        $('#deletePersonnelName').text(`${person.firstName} ${person.lastName}`);
      } else {
        console.warn('Fetch failed or bad data:', result);
        $('#deletePersonnelName').text('Unknown');
      }
    },
    error(xhr, status, err) {
      console.error('AJAX error:', status, err);
      $('#deletePersonnelName').text('Unknown');
    }
  });
});

$('#deletePersonnelForm').on('submit', function(e) {
  e.preventDefault();
  const id = $('#deletePersonnelID').val();

  $.ajax({
    url: 'libs/php/deletePersonnelByID.php',
    type: 'POST',
    dataType: 'json',
    data: { id },
    success(result) {
      if (result.status.code === '200') {
        $('#deletePersonnelModal').modal('hide');
        refreshPersonnelTable();
      } else {
        alert('Delete failed: ' + result.status.description);
      }
    },
    error() {
      alert('AJAX error deleting personnel.');
    }
  });
});
$.ajaxSetup({ cache: false });

// Search filter (you can implement later)
$("#searchInp").on("keyup", function () {
  // your code
  const query = $(this).val().toLowerCase();

  $("#personnelTableBody tr").each(function () {
    const rowText = $(this).text().toLowerCase();
    $(this).toggle(rowText.includes(query));
  });
});

// Refresh button logic
$("#refreshBtn").click(function () {
  if ($("#personnelBtn").hasClass("active")) {
    // Refresh personnel table
    refreshPersonnelTable();
    // Clear the text‐search and show all rows again
    $("#searchInp").val("");
  } else if ($("#departmentsBtn").hasClass("active")) {
    // Refresh department table
    refreshDepartmentTable();
  } else {
    // Refresh location table
    refreshLocationTable();
  }
});

$("#filterBtn").click(function () {
  if (!$("#personnelBtn").hasClass("active")) return;
  // Optional: open a modal to apply filters
  $.ajax({
    url: "libs/php/getAllDepartments.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      const select = $("#filterDepartment").html('<option value="">All Departments</option>');
      $.each(result.data, function () {
        select.append(`<option value="${this.name}">${this.name}</option>`);
      });
    }
  });

  $.ajax({
    url: "libs/php/getAllLocations.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      const select = $("#filterLocation").html('<option value="">All Locations</option>');
      $.each(result.data, function () {
        select.append(`<option value="${this.name}">${this.name}</option>`);
      });
    }
  });

  $("#filterModal").modal("show");
});

$("#personnelBtn").click(function () {
  refreshPersonnelTable();
});

$("#departmentsBtn").click(function () {
  // Refresh department table
  refreshDepartmentTable();
});

$("#locationsBtn").click(function () {
  // Refresh location table
  refreshLocationTable()
});

// EDIT MODAL: Load employee info
$("#editPersonnelModal").on("show.bs.modal", function (e) {
  $.ajax({
    url: "libs/php/getPersonnelByID.php",
    type: "POST",
    dataType: "json",
    data: {
      id: $(e.relatedTarget).attr("data-id")
    },
    success: function (result) {
      if (result.status.code == 200) {
        $("#editPersonnelEmployeeID").val(result.data.personnel[0].id);
        $("#editPersonnelFirstName").val(result.data.personnel[0].firstName);
        $("#editPersonnelLastName").val(result.data.personnel[0].lastName);
        $("#editPersonnelJobTitle").val(result.data.personnel[0].jobTitle);
        $("#editPersonnelEmailAddress").val(result.data.personnel[0].email);
        $("#editPersonnelDepartment").html("");

        $.each(result.data.department, function () {
          $("#editPersonnelDepartment").append(
            $("<option>", {
              value: this.id,
              text: this.name
            })
          );
        });

        $("#editPersonnelDepartment").val(result.data.personnel[0].departmentID);
      } else {
        $("#editPersonnelModal .modal-title").replaceWith("Error retrieving data");
      }
    },
    error: function () {
      $("#editPersonnelModal .modal-title").replaceWith("Error retrieving data");
    }
  });
});

// SUBMIT EDIT
$("#editPersonnelForm").on("submit", function (e) {
  e.preventDefault();

  $.ajax({
    url: "libs/php/updatePersonnel.php",
    type: "POST",
    dataType: "json",
    data: {
      id: $("#editPersonnelEmployeeID").val(),
      firstName: $("#editPersonnelFirstName").val(),
      lastName: $("#editPersonnelLastName").val(),
      jobTitle: $("#editPersonnelJobTitle").val(),
      email: $("#editPersonnelEmailAddress").val(),
      departmentID: $("#editPersonnelDepartment").val()
    },
    success: function (result) {
      if (result.status.code == "200") {
        $("#editPersonnelModal").modal("hide");
        refreshPersonnelTable();
      } else {
        alert("Update failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error updating employee.");
    }
  });
});

$("#addPersonnelModal").on("show.bs.modal", function () {
  // — clear and load departments —
  $("#addPersonnelDepartment").html("");
  $.ajax({
    url: "libs/php/getAllDepartments.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        $.each(result.data, function () {
          $("#addPersonnelDepartment").append(
            $("<option>", {
              value: this.id,
              text: this.name
            })
          );
        });
      } else {
        alert("Failed to load departments.");
      }
    },
    error: function () {
      alert("Error loading departments.");
    }
  });

  // ⇣⇣⇣ ADD THIS BLOCK TO ALSO LOAD LOCATIONS ⇣⇣⇣
  $("#addPersonnelLocation").html("");
  $.ajax({
    url: "libs/php/getAllLocations.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        $.each(result.data, function () {
          $("#addPersonnelLocation").append(
            $("<option>", {
              value: this.id,
              text: this.name
            })
          );
        });
      } else {
        alert("Failed to load locations.");
      }
    },
    error: function () {
      alert("Error loading locations.");
    }
  });
});

// DELETE MODAL: Capture ID
$("#deletePersonnelModal").on("show.bs.modal", function (e) {
  let id = $(e.relatedTarget).data("id");
  $("#deletePersonnelID").val(id);
});

// CONFIRM DELETE
$("#confirmDeletePersonnelBtn").on("click", function () {
  let id = $("#deletePersonnelID").val();

  $.ajax({
    url: "libs/php/deletePersonnelByID.php",
    type: "POST",
    dataType: "json",
    data: { id: id },
    success: function (result) {
      if (result.status.code === "200") {
        $("#deletePersonnelModal").modal("hide");
        refreshPersonnelTable(); // ✅ force UI update
      } else {
        alert("Delete failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error while deleting employee.");
    }
  });
});

$("#editDepartmentModal").on("show.bs.modal", function (e) {
  const deptID = $(e.relatedTarget).data("id");

  $.ajax({
    url: "libs/php/getDepartmentByID.php",
    type: "POST",
    dataType: "json",
    data: { id: deptID },
    success: function (result) {
      if (result.status.code === "200") {
        const dept = result.data[0]; // ✅ FIXED: use flat array
        $("#editDepartmentID").val(dept.id);
        $("#editDepartmentName").val(dept.name);

        // Now get locations separately
        $.ajax({
          url: "libs/php/getAllLocations.php", // assumes this file exists
          type: "GET",
          dataType: "json",
          success: function (locResult) {
            if (locResult.status.code === "200") {
              const select = $("#editDepartmentLocation").html("");

              $.each(locResult.data, function () {
                select.append(
                  $("<option>", {
                    value: this.id,
                    text: this.name
                  })
                );
              });

              $("#editDepartmentLocation").val(dept.locationID);
            } else {
              alert("Could not load locations.");
            }
          },
          error: function () {
            alert("Error retrieving locations.");
          }
        });

      } else {
        alert("Failed to load department data.");
      }
    },
    error: function () {
      alert("AJAX error loading department.");
    }
  });
});

$("#editDepartmentForm").on("submit", function (e) {
  e.preventDefault();

  $.ajax({
    url: "libs/php/updateDepartment.php",
    type: "POST",
    dataType: "json",
    data: {
      id: $("#editDepartmentID").val(),
      name: $("#editDepartmentName").val(),
      locationID: $("#editDepartmentLocation").val()
    },
    success: function (result) {
      if (result.status.code === "200") {
        $("#editDepartmentModal").modal("hide");
        refreshDepartmentTable();
      } else {
        alert("Update failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error updating department.");
    }
  });
});

function refreshDepartmentTable() {
  $.ajax({
    url: "libs/php/getAllDepartments.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        const tableBody = $("#departmentTableBody");
        tableBody.html("");

        $.each(result.data, function (i, dept) {
          const row = `
            <tr>
              <td class="align-middle text-nowrap">${dept.name}</td>
              <td class="align-middle text-nowrap">${dept.locationName}</td>
              <td class="align-middle text-end text-nowrap">
                <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#editDepartmentModal" data-id="${dept.id}">
                  <i class="fa-solid fa-pencil fa-fw"></i>
                </button>
                <button type="button" class="btn btn-primary btn-sm deleteDepartmentBtn" data-id="${dept.id}" data-name="${dept.name}">
                  <i class="fa-solid fa-trash fa-fw"></i>
                </button>
              </td>
            </tr>
          `;
          tableBody.append(row);
        });
      } else {
        alert("Failed to load department data.");
      }
    },
    error: function () {
      alert("AJAX error loading departments.");
    }
  });
}

// Open modal and populate locations
$("#addDepartmentModal").on("show.bs.modal", function () {
  $("#addDepartmentLocation").html("");

  $.ajax({
    url: "libs/php/getAllLocations.php", // You may need to create this PHP file if it's not present
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        $.each(result.data, function () {
          $("#addDepartmentLocation").append(
            $("<option>", {
              value: this.id,
              text: this.name
            })
          );
        });
      } else {
        alert("Failed to load locations.");
      }
    },
    error: function () {
      alert("AJAX error loading locations.");
    }
  });
});

// Open delete confirmation modal and store department ID
$(document).on("click", ".deleteDepartmentBtn", function () {
  const id   = $(this).data("id");
  const name = $(this).data("name");

  $("#deleteDepartmentID").val(id);
  $("#deleteDepartmentName").text(name);
  $("#deleteDepartmentModal").modal("show");
});

// On confirm, call deleteDepartmentByID.php
$("#confirmDeleteDepartmentBtn").on("click", function () {
  const id = $("#deleteDepartmentID").val();

  $.ajax({
    url: "libs/php/deleteDepartmentByID.php",
    type: "POST",
    dataType: "json",
    data: { id: id },
    success: function (result) {
      if (result.status.code === "200") {
        $("#deleteDepartmentModal").modal("hide");
        refreshDepartmentTable();
      } else {
        alert("Delete failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error while deleting department.");
    }
  });
});

// Open modal — optional reset logic if needed
$("#addLocationModal").on("show.bs.modal", function () {
  $("#addLocationName").val("");
});

// Handle form submission
$("#addLocationForm").on("submit", function (e) {
  e.preventDefault();

  $.ajax({
    url: "libs/php/insertLocation.php", // 🔧 We'll create this next
    type: "POST",
    dataType: "json",
    data: {
      name: $("#addLocationName").val()
    },
    success: function (result) {
      if (result.status.code === "200") {
        $("#addLocationModal").modal("hide");
        $("#addLocationForm")[0].reset();
        refreshLocationTable();
      } else {
        alert("Insert failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error while adding location.");
    }
  });
});

function refreshLocationTable() {
  $.ajax({
    url: "libs/php/getAllLocations.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        const tableBody = $("#locationTableBody");
        tableBody.html("");

        $.each(result.data, function (i, location) {
          const row = `
            <tr>
              <td class="align-middle text-nowrap">${location.name}</td>
              <td class="align-middle text-end text-nowrap">
                <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#editLocationModal" data-id="${location.id}">
                  <i class="fa-solid fa-pencil fa-fw"></i>
                </button>
                <button type="button" class="btn btn-primary btn-sm deleteLocationBtn" data-id="${location.id}" data-name="${location.name}">
                  <i class="fa-solid fa-trash fa-fw"></i>
                </button>
              </td>
            </tr>
          `;
          tableBody.append(row);
        });
      } else {
        alert("Failed to load locations.");
      }
    },
    error: function () {
      alert("AJAX error loading locations.");
    }
  });
}

// Open modal and populate location data
$("#editLocationModal").on("show.bs.modal", function (e) {
  const locationID = $(e.relatedTarget).data("id");

  $.ajax({
    url: "libs/php/getLocationByID.php", // You may need to create this
    type: "POST",
    dataType: "json",
    data: { id: locationID },
    success: function (result) {
      if (result.status.code === "200") {
        $("#editLocationID").val(result.data[0].id);
        $("#editLocationName").val(result.data[0].name);
      } else {
        alert("Failed to load location.");
      }
    },
    error: function () {
      alert("AJAX error loading location.");
    }
  });
});

// Handle submit for update
$("#editLocationForm").on("submit", function (e) {
  e.preventDefault();

  $.ajax({
    url: "libs/php/updateLocation.php", // 🔧 We’ll build this next
    type: "POST",
    dataType: "json",
    data: {
      id: $("#editLocationID").val(),
      name: $("#editLocationName").val()
    },
    success: function (result) {
      if (result.status.code === "200") {
        $("#editLocationModal").modal("hide");
        refreshLocationTable();
      } else {
        alert("Update failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error updating location.");
    }
  });
});

// Confirm delete logic
$("#confirmDeleteLocationBtn").on("click", function () {
  const id = $("#deleteLocationID").val();

  $.ajax({
    url: "libs/php/deleteLocationByID.php",
    type: "POST",
    dataType: "json",
    data: { id: id },
    success: function (result) {
      if (result.status.code === "200") {
        $("#deleteLocationModal").modal("hide");
        refreshLocationTable();
      } else {
        alert("Delete failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error while deleting location.");
    }
  });
});

$("#applyFilterBtn").click(function () {
  const selectedDept = $("#filterDepartment").val().toLowerCase();
  const selectedLoc = $("#filterLocation").val().toLowerCase();

  $("#filterModal").modal("hide");

  $("#personnelTableBody tr").each(function () {
    const rowDept = $(this).find("td:nth-child(2)").text().toLowerCase();
    const rowLoc = $(this).find("td:nth-child(3)").text().toLowerCase();

    const show =
      (selectedDept === "" || rowDept === selectedDept) &&
      (selectedLoc === "" || rowLoc === selectedLoc);

    $(this).toggle(show);
  });
});

$("#clearFilterBtn").click(function () {
  // Reset filter dropdowns
  $("#filterDepartment").val("");
  $("#filterLocation").val("");

  // Show all rows
  $("#personnelTableBody tr").show();

  // Optional: clear search input as well
  $("#searchInp").val("");

  $("#filterModal").modal("hide");
});

// OPTIONAL: Auto-refresh on initial load
$(document).ready(function () {
  refreshPersonnelTable();
  refreshDepartmentTable();
  refreshLocationTable();

  // 1) Whenever you switch tabs, toggle Filter button enabled only on Personnel
  $('button[data-bs-toggle="tab"]').on('shown.bs.tab', function(e) {
    const isPersonnel = e.target.id === 'personnelBtn';
    $('#filterBtn').prop('disabled', !isPersonnel);
  });

  // 2) On initial load, disable Filter if not on Personnel
  const startPersonnel = $('#personnelBtn').hasClass('active');
  $('#filterBtn').prop('disabled', !startPersonnel);

});

// ------------ DELETE PERSONNEL ------------
// DELETE PERSONNEL MODAL
$(document).on('show.bs.modal', '#deletePersonnelModal', function(e) {
  const id = $(e.relatedTarget).data('id');
  $('#deletePersonnelID').val(id);
  $('#deletePersonnelName').text('Loading…');

  $.ajax({
    url: 'libs/php/getPersonnelByID.php',
    type: 'POST',
    dataType: 'json',
    data: { id },
    success(result) {
      console.log('getPersonnelByID:', result);
      const code = Number(result.status.code);
      const person = result.data.personnel?.[0];
      if (code === 200 && person) {
        $('#deletePersonnelName').text(`${person.firstName} ${person.lastName}`);
      } else {
        console.warn('Fetch failed or bad data:', result);
        $('#deletePersonnelName').text('Unknown');
      }
    },
    error(xhr, status, err) {
      console.error('AJAX error:', status, err);
      $('#deletePersonnelName').text('Unknown');
    }
  });
});

$('#deletePersonnelForm').on('submit', function(e) {
  e.preventDefault();
  const id = $('#deletePersonnelID').val();

  $.ajax({
    url: 'libs/php/deletePersonnelByID.php',
    type: 'POST',
    dataType: 'json',
    data: { id },
    success(result) {
      if (result.status.code === '200') {
        $('#deletePersonnelModal').modal('hide');
        refreshPersonnelTable();
      } else {
        alert('Delete failed: ' + result.status.description);
      }
    },
    error() {
      alert('AJAX error deleting personnel.');
    }
  });
});

// ------------------------------------------------------------
// single catch-all for show.bs.modal
$(document).on('show.bs.modal', '.modal', function(e) {
  const id = e.target.id;

  // skip the three that never need fresh dropdowns
    if (
    id === 'addLocationModal'               ||
    id === 'areYouSureDeleteDepartmentModal'||
    id === 'cantDeleteDepartmentModal'      ||
    id === 'areYouSureDeleteLocationModal'  ||
    id === 'cantDeleteLocationModal'
  ) {
    return;
  }
  // reload your two filters every time
  loadDepartments('#filterDepartment', true);
  loadLocations(  '#filterLocation',   true);

  // reload every department <select> in your Add/Edit *Personnel* forms
  loadDepartments('#addPersonnelModal select[name="department"]', false);
  loadDepartments('#editPersonnelModal select[name="department"]', false);

  // reload every location <select> in your Add/Edit *Personnel* forms
  loadLocations('#addPersonnelModal select[name="location"]', false);
  loadLocations('#editPersonnelModal select[name="location"]', false);

  // reload *location* <select> in your Add/Edit *Department* forms
  loadLocations('#addDepartmentModal select[name="location"]', false);
  loadLocations('#editDepartmentModal select[name="location"]', false);
});

// After any modal finishes hiding…
$(document).on('hidden.bs.modal', '.modal', function () {
  // 1) Reset any <form> inside it
  const $form = $(this).find('form');
  if ($form.length) {
    $form[0].reset();

    // 2) Remove validation states/messages if you use them
    $form.find('.is-invalid').removeClass('is-invalid');
    $form.find('.invalid-feedback').remove();

    // 3) Tear down any dynamic UI (e.g. previews, extra inputs)
    // $(this).find('.dynamic-field').remove();
  }

  // 4) If you manually enabled/disabled buttons, put them back
  $(this).find('button[type="submit"]').prop('disabled', false);
});

// ------------------------------------------------------------
// tear down any modal after it hides
$(document).on('hidden.bs.modal', '.modal', function () {
  const $modal = $(this);

  // 1) reset & clear any <form> in here
  const $form = $modal.find('form');
  if ($form.length) {
    // reset fields
    $form[0].reset();

    // clear bootstrap validation states/messages
    $form.find('.is-invalid').removeClass('is-invalid');
    $form.find('.invalid-feedback').remove();

    // if you injected dynamic elements (e.g. previews), nuke them:
    // $modal.find('.dynamic-field').remove();
  }

  // 2) re-enable any submit buttons
  $modal.find('button[type="submit"]').prop('disabled', false);
});

// ------------------------------------------------------------
// form‐submit handlers for all your data‐entry modals
// (NO listener here for the filter modal — that's button-driven)

// ADD PERSONNEL
$('#addPersonnelForm').on('submit', function(e) {
  e.preventDefault();
  const payload = {
    firstName: $('#addPersonnelFirstName').val(),
    lastName:  $('#addPersonnelLastName').val(),
    jobTitle:  $('#addPersonnelJobTitle').val(),
    email:     $('#addPersonnelEmailAddress').val(),
    departmentID: $('#addPersonnelDepartment').val()
  };
  $.post('libs/php/insertPersonnel.php', payload, function(result) {
    $('#addPersonnelModal').modal('hide');
    refreshPersonnelTable();
  }, 'json');
});

// EDIT PERSONNEL
$('#editPersonnelForm').on('submit', function(e) {
  e.preventDefault();
  const payload = {
    id:        $('#editPersonnelEmployeeID').val(),
    firstName: $('#editPersonnelFirstName').val(),
    lastName:  $('#editPersonnelLastName').val(),
    jobTitle:  $('#editPersonnelJobTitle').val(),
    email:     $('#editPersonnelEmailAddress').val(),
    departmentID: $('#editPersonnelDepartment').val()
  };
  $.post('libs/php/updatePersonnel.php', payload, function(result) {
    $('#editPersonnelModal').modal('hide');
    refreshPersonnelTable();
  }, 'json');
});

// DELETE PERSONNEL
$('#deletePersonnelForm').on('submit', function(e) {
  e.preventDefault();
  const id = $('#deletePersonnelID').val();
  $.post('libs/php/deletePersonnelByID.php', { id }, function(result) {
    $('#deletePersonnelModal').modal('hide');
    refreshPersonnelTable();
  }, 'json');
});

// EDIT DEPARTMENT
$('#editDepartmentForm').on('submit', function(e) {
  e.preventDefault();
  const payload = {
    id:         $('#editDepartmentID').val(),
    name:       $('#editDepartmentName').val(),
    locationID: $('#editDepartmentLocation').val()
  };
  $.post('libs/php/updateDepartment.php', payload, function(result) {
    $('#editDepartmentModal').modal('hide');
    refreshDepartmentTable();
  }, 'json');
});

// DELETE DEPARTMENT
$('#deleteDepartmentForm').on('submit', function(e) {
  e.preventDefault();
  const id = $('#deleteDepartmentID').val();
  $.post('libs/php/deleteDepartmentByID.php', { id }, function(result) {
    $('#deleteDepartmentModal').modal('hide');
    refreshDepartmentTable();
  }, 'json');
});

// EDIT LOCATION
$('#editLocationForm').on('submit', function(e) {
  e.preventDefault();
  const payload = {
    id:   $('#editLocationID').val(),
    name: $('#editLocationName').val()
  };
  $.post('libs/php/updateLocation.php', payload, function(result) {
    $('#editLocationModal').modal('hide');
    refreshLocationTable();
  }, 'json');
});

$("#filterDepartment").on("change", function() {
  if (this.value) {
    // clear & disable the other select
    $("#filterLocation").val("").prop("disabled", true);
  } else {
    // re-enable when department is cleared
    $("#filterLocation").prop("disabled", false);
  }
});

$("#filterLocation").on("change", function() {
  if (this.value) {
    $("#filterDepartment").val("").prop("disabled", true);
  } else {
    $("#filterDepartment").prop("disabled", false);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// LOCATION DELETE: check then show modal
// ─────────────────────────────────────────────────────────────────────────────
$(document).on("click", ".deleteLocationBtn", function () {
  const locId = $(this).data("id");
  $.ajax({
    url: "libs/php/checkLocationUse.php",
    method: "POST",
    dataType: "json",
    data: { id: locId },
    success(result) {
      if (result.status.code !== "200") {
        return console.error("checkLocationUse error:", result.status.description);
      }
      const info  = result.data[0];
      const count = parseInt(info.departmentCount, 10);
      const name  = info.locationName;

      if (count > 0) {
        // 2a) cannot delete
        $("#cantDeleteLocName").text(name);
        $("#locationDependentCount").text(count);
        $("#cantDeleteLocationModal").modal("show");
      } else {
        // 2b) confirm delete
        $("#areYouSureLocName").text(name);
        $("#deleteLocationID").val(locId);
        $("#areYouSureDeleteLocationModal").modal("show");
      }
    },
    error(jqXHR, textStatus, errorThrown) {
      console.error("AJAX error checking location:", textStatus, errorThrown);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// LOCATION DELETE: actually delete when “YES” is clicked
// ─────────────────────────────────────────────────────────────────────────────
$("#deleteLocationForm").on("submit", function (e) {
  e.preventDefault();
  const locId = $("#deleteLocationID").val();

  $.ajax({
    url: "libs/php/deleteLocationByID.php",
    method: "POST",
    dataType: "json",
    data: { id: locId },
    success(result) {
      if (result.status.code !== "200") {
        return console.error("deleteLocation error:", result.status.description);
      }
      // Remove the row from the table
      $(`.deleteLocationBtn[data-id="${locId}"]`)
        .closest("tr")
        .fadeOut(200, function () { $(this).remove(); });

      // Hide the modal
      $("#areYouSureDeleteLocationModal").modal("hide");
    },
    error(jqXHR, textStatus, errorThrown) {
      console.error("AJAX error deleting location:", textStatus, errorThrown);
    }
  });
});

$("#filterModal").on("show.bs.modal", function() {
  // reset both selects
  $("#filterDepartment, #filterLocation")
    .prop("disabled", false)
    .val("");
});

// XOR logic on change:
$("#filterDepartment").on("change", function() {
  if (this.value) {
    $("#filterLocation").val("").prop("disabled", true);
  } else {
    $("#filterLocation").prop("disabled", false);
  }
});
$("#filterLocation").on("change", function() {
  if (this.value) {
    $("#filterDepartment").val("").prop("disabled", true);
  } else {
    $("#filterDepartment").prop("disabled", false);
  }
});

$(function(){
  // Single, delegated click handler for the Add (+) button
  $(document).on("click", "#addBtn", function(){
    // find the ID of the active nav button
    const activeTabId = $(".nav-link.active").attr("id");

    // map tab IDs → modal IDs
    const modalFor = {
      personnelBtn: "#addPersonnelModal",
      departmentsBtn: "#addDepartmentModal",
      locationsBtn: "#addLocationModal"
    };

    const whichModal = modalFor[activeTabId];
    if (whichModal) {
      $(whichModal).modal("show");
    } else {
      console.warn("No modal mapped for active tab:", activeTabId);
    }
  });
});

// Clear search input when switching tabs
$('#myTab button[data-bs-toggle="tab"]').on('shown.bs.tab', function () {
  $('#searchInp').val('');         // Clear the search field
  $('#searchInp').trigger('keyup'); // Re-apply the filtering (i.e., show all rows)
});