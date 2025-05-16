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
    refreshPersonnelTable();
  } else if ($("#departmentsBtn").hasClass("active")) {
    // Refresh department table
    refreshDepartmentTable();
  } else {
    // Refresh location table
  }
});

$("#filterBtn").click(function () {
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

$("#addBtn").click(function () {
  if ($("#personnelBtn").hasClass("active")) {
    $("#addPersonnelModal").modal("show");
  } else if ($("#departmentsBtn").hasClass("active")) {
  $("#addDepartmentModal").modal("show");
  } else if ($("#locationsBtn").hasClass("active")) {
  $("#addLocationModal").modal("show");
  }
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

// ADD MODAL: Populate departments
$("#addPersonnelModal").on("show.bs.modal", function () {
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
});

// SUBMIT ADD
$("#addPersonnelForm").on("submit", function (e) {
  e.preventDefault();

  $.ajax({
    url: "libs/php/insertPersonnel.php",
    type: "POST",
    dataType: "json",
    data: {
      firstName: $("#addPersonnelFirstName").val(),
      lastName: $("#addPersonnelLastName").val(),
      jobTitle: $("#addPersonnelJobTitle").val(),
      email: $("#addPersonnelEmailAddress").val(),
      departmentID: $("#addPersonnelDepartment").val()
    },
    success: function (result) {
      if (result.status.code === "200") {
        $("#addPersonnelModal").modal("hide");
        $("#addPersonnelForm")[0].reset();
        refreshPersonnelTable();
      } else {
        alert("Insert failed: " + result.status.description);
      }
    },
    error: function () {
      alert("AJAX error while adding personnel.");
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

// PERSONNEL TABLE REFRESH
function refreshPersonnelTable() {
  $.ajax({
    url: "libs/php/getAll.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        let tableBody = $("#personnelTableBody");
        tableBody.html("");

        $.each(result.data, function (i, person) {
          let row = `
            <tr>
              <td class="align-middle text-nowrap">${person.lastName}, ${person.firstName}</td>
              <td class="align-middle text-nowrap d-none d-md-table-cell">${person.department}</td>
              <td class="align-middle text-nowrap d-none d-md-table-cell">${person.location}</td>
              <td class="align-middle text-nowrap d-none d-md-table-cell">${person.email}</td>
              <td class="text-end text-nowrap">
                <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#editPersonnelModal" data-id="${person.id}">
                  <i class="fa-solid fa-pencil fa-fw"></i>
                </button>
                <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#deletePersonnelModal" data-id="${person.id}">
                  <i class="fa-solid fa-trash fa-fw"></i>
                </button>
              </td>
            </tr>
          `;
          tableBody.append(row);
        });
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
              
              <td class="align-middle text-end text-nowrap">
                <button type="button" class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#editDepartmentModal" data-id="${dept.id}">
                  <i class="fa-solid fa-pencil fa-fw"></i>
                </button>
                <button type="button" class="btn btn-primary btn-sm deleteDepartmentBtn" data-id="${dept.id}">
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

// Open delete confirmation modal and store department ID
$(document).on("click", ".deleteDepartmentBtn", function () {
  const id = $(this).data("id");
  $("#deleteDepartmentID").val(id);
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
                <button type="button" class="btn btn-primary btn-sm deleteLocationBtn" data-id="${location.id}">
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

// Open delete modal and set ID
$(document).on("click", ".deleteLocationBtn", function () {
  const id = $(this).data("id");
  $("#deleteLocationID").val(id);
  $("#deleteLocationModal").modal("show");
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
});

