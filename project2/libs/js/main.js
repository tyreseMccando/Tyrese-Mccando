// ============================================================================
// CONFIGURATION & UTILITIES
// ============================================================================
$.ajaxSetup({ cache: false });

// Utility functions for loading dropdown options
function loadDepartments(intoSelector, includeBlank) {
  $.getJSON('libs/php/getAllDepartments.php', function(result) {
    const $sel = $(intoSelector).empty();
    if (includeBlank) {
      $sel.append('<option value="">All Departments</option>');
    }
    $.each(result.data, function() {
      $sel.append($('<option>', { value: this.name, text: this.name }));
    });
  });
}

function loadLocations(intoSelector, includeBlank) {
  $.getJSON('libs/php/getAllLocations.php', function(result) {
    const $sel = $(intoSelector).empty();
    if (includeBlank) {
      $sel.append('<option value="">All Locations</option>');
    }
    $.each(result.data, function() {
      $sel.append($('<option>', { value: this.name, text: this.name }));
    });
  });
}

// ============================================================================
// TABLE REFRESH FUNCTIONS
// ============================================================================

function refreshPersonnelTable() {
  $.ajax({
    url: "libs/php/getAll.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        const tbody = document.getElementById('personnelTableBody');
        tbody.innerHTML = '';
        const frag = document.createDocumentFragment();

        result.data.forEach(person => {
          const tr = document.createElement('tr');

          // Name cell
          const tdName = document.createElement('td');
          tdName.className = 'align-middle text-nowrap';
          tdName.textContent = `${person.lastName}, ${person.firstName}`;
          tr.appendChild(tdName);

          // Department cell
          const tdDept = document.createElement('td');
          tdDept.className = 'align-middle text-nowrap d-none d-md-table-cell';
          tdDept.textContent = person.department;
          tr.appendChild(tdDept);

          // Location cell
          const tdLoc = document.createElement('td');
          tdLoc.className = 'align-middle text-nowrap d-none d-md-table-cell';
          tdLoc.textContent = person.location;
          tr.appendChild(tdLoc);

          // Email cell
          const tdEmail = document.createElement('td');
          tdEmail.className = 'align-middle text-nowrap d-none d-md-table-cell';
          tdEmail.textContent = person.email;
          tr.appendChild(tdEmail);

          // Actions cell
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

          frag.appendChild(tr);
        });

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

// ============================================================================
// NAVIGATION & CONTROLS
// ============================================================================

// Tab navigation
$("#personnelBtn").click(function () {
  refreshPersonnelTable();
});

$("#departmentsBtn").click(function () {
  refreshDepartmentTable();
});

$("#locationsBtn").click(function () {
  refreshLocationTable();
});

$("#refreshBtn").click(function () {
  // Reset search input and re-enable filter button
  $("#searchInp").val("");
  $("#filterBtn").prop("disabled", false);

  // Reset filters
  currentFilterDepartment = "";
  currentFilterLocation = "";

  // Reset filter dropdowns if modal has been initialized
  $('#filterDepartment').val('');
  $('#filterLocation').val('');

  // Show all personnel rows in case filter was active
  $("#personnelTableBody tr").show();

  // Reload relevant tab content
  if ($("#personnelBtn").hasClass("active")) {
    refreshPersonnelTable();
  } else if ($("#departmentsBtn").hasClass("active")) {
    refreshDepartmentTable();
  } else {
    refreshLocationTable();
  }
});

// Search functionality
$("#searchInp").on("keyup", function () {
  const query = $(this).val().toLowerCase();
  $("#personnelTableBody tr").each(function () {
    const rowText = $(this).text().toLowerCase();
    $(this).toggle(rowText.includes(query));
  });
});

// Clear search when switching tabs
$('#myTab button[data-bs-toggle="tab"]').on('shown.bs.tab', function () {
  $('#searchInp').val('');
  $('#searchInp').trigger('keyup');
});

// ============================================================================
// FILTER FUNCTIONALITY
// ============================================================================
// Global variables to store filter state
let currentFilterDepartment = "";
let currentFilterLocation = "";

// Filter button
$("#filterBtn").click(function () {
  if (!$("#personnelBtn").hasClass("active")) return;
  $("#filterModal").modal("show");
});

// When the modal is about to be shown, restore selection and reload dropdowns
$("#filterModal").on("show.bs.modal", function () {
  const $deptSelect = $('#filterDepartment');
  const $locSelect = $('#filterLocation');
  
  // Capture the filter state when the modal opens
  const previousDept = currentFilterDepartment;
  const previousLoc = currentFilterLocation;
  
  // Load departments
  $.ajax({
    url: "libs/php/getAllDepartments.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      $deptSelect.empty().append('<option value="">All Departments</option>');
      $.each(result.data, function () {
        $deptSelect.append(`<option value="${this.name}">${this.name}</option>`);
      });
      $deptSelect.val(previousDept); // Restore previous selection
    }
  });
  
  // Load locations
  $.ajax({
    url: "libs/php/getAllLocations.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      $locSelect.empty().append('<option value="">All Locations</option>');
      $.each(result.data, function () {
        $locSelect.append(`<option value="${this.name}">${this.name}</option>`);
      });
      $locSelect.val(previousLoc); // Restore previous selection
    }
  });
});

$("#filterDepartment").on("change", function () {
  const selected = $(this).val();
  currentFilterDepartment = selected;
  applyFilter(); // Just apply the filter without clearing location
});

$("#filterLocation").on("change", function () {
  const selected = $(this).val();
  currentFilterLocation = selected;
  applyFilter(); // Just apply the filter without clearing department
});

// Apply the filter to the personnel table
function applyFilter() {
  const selectedDept = currentFilterDepartment.toLowerCase();
  const selectedLoc = currentFilterLocation.toLowerCase();
  
  $("#personnelTableBody tr").each(function () {
    const rowDept = $(this).find("td:nth-child(2)").text().toLowerCase();
    const rowLoc = $(this).find("td:nth-child(3)").text().toLowerCase();
    
    const show = (selectedDept === "" || rowDept === selectedDept) &&
                 (selectedLoc === "" || rowLoc === selectedLoc);
    
    $(this).toggle(show);
  });
}

// Clear filter button - FIXED VERSION
$("#clearFilterBtn").click(function () {
  // Reset the current filter state FIRST - this is the key fix
  currentFilterDepartment = "";
  currentFilterLocation = "";
  
  // Clear dropdowns visually (the modal will reload them on next open)
  $('#filterDepartment').val('');
  $('#filterLocation').val('');
  
  // Reset UI
  $("#personnelTableBody tr").show();
  $("#searchInp").val("");
  
  // Refresh the personnel list (if needed)
  refreshPersonnelTable();
  
  // Hide modal
  $("#filterModal").modal("hide");
});

// ============================================================================
// MODAL MANAGEMENT
// ============================================================================

$(document).on('show.bs.modal', '.modal', function(e) {
  const id = e.target.id;

  const skipModals = [
    'addLocationModal',
    'areYouSureDeleteDepartmentModal',
    'cantDeleteDepartmentModal',
    'areYouSureDeleteLocationModal',
    'cantDeleteLocationModal'
  ];

  if (skipModals.includes(id)) return;

  // Reload dropdowns for personnel and departments modals
  loadDepartments('#addPersonnelModal select[name="department"]', false);
  loadDepartments('#editPersonnelModal select[name="department"]', false);
  loadLocations('#addPersonnelModal select[name="location"]', false);
  loadLocations('#editPersonnelModal select[name="location"]', false);
  loadLocations('#addDepartmentModal select[name="location"]', false);
  loadLocations('#editDepartmentModal select[name="location"]', false);
});

// Cleanup all modals except the filter
$(document).on('hidden.bs.modal', '.modal', function () {
  const $modal = $(this);
  if ($modal.attr('id') === 'filterModal') return;

  const $form = $modal.find('form');
  if ($form.length) {
    $form[0].reset();
    $form.find('.is-invalid').removeClass('is-invalid');
    $form.find('.invalid-feedback').remove();
  }

  $modal.find('button[type="submit"]').prop('disabled', false);
});

// ============================================================================
// PERSONNEL OPERATIONS
// ============================================================================

// Add personnel modal setup
$("#addPersonnelModal").on("show.bs.modal", function () {
  $("#addPersonnelDepartment, #addPersonnelLocation").html("");
  
  $.ajax({
    url: "libs/php/getAllDepartments.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        $.each(result.data, function () {
          $("#addPersonnelDepartment").append($("<option>", { value: this.id, text: this.name }));
        });
      }
    }
  });

  $.ajax({
    url: "libs/php/getAllLocations.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        $.each(result.data, function () {
          $("#addPersonnelLocation").append($("<option>", { value: this.id, text: this.name }));
        });
      }
    }
  });
});

// Edit personnel modal setup
$("#editPersonnelModal").on("show.bs.modal", function (e) {
  $.ajax({
    url: "libs/php/getPersonnelByID.php",
    type: "POST",
    dataType: "json",
    data: { id: $(e.relatedTarget).attr("data-id") },
    success: function (result) {
      if (result.status.code == 200) {
        const person = result.data.personnel[0];
        $("#editPersonnelEmployeeID").val(person.id);
        $("#editPersonnelFirstName").val(person.firstName);
        $("#editPersonnelLastName").val(person.lastName);
        $("#editPersonnelJobTitle").val(person.jobTitle);
        $("#editPersonnelEmailAddress").val(person.email);
        
        $("#editPersonnelDepartment").html("");
        $.each(result.data.department, function () {
          $("#editPersonnelDepartment").append($("<option>", { value: this.id, text: this.name }));
        });
        $("#editPersonnelDepartment").val(person.departmentID);
      }
    }
  });
});

// Delete personnel modal setup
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
      const person = result.data.personnel?.[0];
      if (result.status.code == 200 && person) {
        $('#deletePersonnelName').text(`${person.firstName} ${person.lastName}`);
      } else {
        $('#deletePersonnelName').text('Unknown');
      }
    },
    error() {
      $('#deletePersonnelName').text('Unknown');
    }
  });
});

// ============================================================================
// DEPARTMENT OPERATIONS
// ============================================================================

// Add department modal setup
$("#addDepartmentModal").on("show.bs.modal", function () {
  $("#addDepartmentLocation").html("");
  $.ajax({
    url: "libs/php/getAllLocations.php",
    type: "GET",
    dataType: "json",
    success: function (result) {
      if (result.status.code === "200") {
        $.each(result.data, function () {
          $("#addDepartmentLocation").append($("<option>", { value: this.id, text: this.name }));
        });
      }
    }
  });
});

// Edit department modal setup
$("#editDepartmentModal").on("show.bs.modal", function (e) {
  const deptID = $(e.relatedTarget).data("id");

  $.ajax({
    url: "libs/php/getDepartmentByID.php",
    type: "POST",
    dataType: "json",
    data: { id: deptID },
    success: function (result) {
      if (result.status.code === "200") {
        const dept = result.data[0];
        $("#editDepartmentID").val(dept.id);
        $("#editDepartmentName").val(dept.name);

        $.ajax({
          url: "libs/php/getAllLocations.php",
          type: "GET",
          dataType: "json",
          success: function (locResult) {
            if (locResult.status.code === "200") {
              const select = $("#editDepartmentLocation").html("");
              $.each(locResult.data, function () {
                select.append($("<option>", { value: this.id, text: this.name }));
              });
              $("#editDepartmentLocation").val(dept.locationID);
            }
          }
        });
      }
    }
  });
});

// Delete department with dependency check
$(document).on("click", ".deleteDepartmentBtn", function() {
  const deptID = $(this).data("id");
  $.post("libs/php/checkDepartmentUse.php", { id: deptID }, function(resp) {
    if (resp.status.code !== "200") {
      return alert("Error checking dependencies");
    }
    const info = resp.data[0];
    if (info.personnelCount > 0) {
      $("#cantDeleteDeptName").text(info.departmentName);
      $("#personnelCount").text(info.personnelCount);
      $("#cantDeleteDepartmentModal").modal("show");
    } else {
      $("#areYouSureDeptName").text(info.departmentName);
      $("#deleteDepartmentID").val(deptID);
      $("#areYouSureDeleteDepartmentModal").modal("show");
    }
  }, "json");
});

// ============================================================================
// LOCATION OPERATIONS
// ============================================================================

// Add location modal setup
$("#addLocationModal").on("show.bs.modal", function () {
  $("#addLocationName").val("");
});

// Edit location modal setup
$("#editLocationModal").on("show.bs.modal", function (e) {
  const locationID = $(e.relatedTarget).data("id");

  $.ajax({
    url: "libs/php/getLocationByID.php",
    type: "POST",
    dataType: "json",
    data: { id: locationID },
    success: function (result) {
      if (result.status.code === "200") {
        $("#editLocationID").val(result.data[0].id);
        $("#editLocationName").val(result.data[0].name);
      }
    }
  });
});

// Delete location with dependency check
$(document).on("click", ".deleteLocationBtn", function () {
  const locId = $(this).data("id");
  $.ajax({
    url: "libs/php/checkLocationUse.php",
    method: "POST",
    dataType: "json",
    data: { id: locId },
    success(result) {
      if (result.status.code !== "200") return;
      
      const info = result.data[0];
      const count = parseInt(info.departmentCount, 10);
      const name = info.locationName;

      if (count > 0) {
        $("#cantDeleteLocName").text(name);
        $("#locationDependentCount").text(count);
        $("#cantDeleteLocationModal").modal("show");
      } else {
        $("#areYouSureLocName").text(name);
        $("#deleteLocationID").val(locId);
        $("#areYouSureDeleteLocationModal").modal("show");
      }
    }
  });
});

// ============================================================================
// FORM SUBMISSION HANDLERS
// ============================================================================

// Personnel forms
$('#addPersonnelForm').on('submit', function(e) {
  e.preventDefault();
  const payload = {
    firstName: $('#addPersonnelFirstName').val(),
    lastName: $('#addPersonnelLastName').val(),
    jobTitle: $('#addPersonnelJobTitle').val(),
    email: $('#addPersonnelEmailAddress').val(),
    departmentID: $('#addPersonnelDepartment').val()
  };
  $.post('libs/php/insertPersonnel.php', payload, function() {
    $('#addPersonnelModal').modal('hide');
    refreshPersonnelTable();
  }, 'json');
});

$('#editPersonnelForm').on('submit', function(e) {
  e.preventDefault();
  const payload = {
    id: $('#editPersonnelEmployeeID').val(),
    firstName: $('#editPersonnelFirstName').val(),
    lastName: $('#editPersonnelLastName').val(),
    jobTitle: $('#editPersonnelJobTitle').val(),
    email: $('#editPersonnelEmailAddress').val(),
    departmentID: $('#editPersonnelDepartment').val()
  };
  $.post('libs/php/updatePersonnel.php', payload, function() {
    $('#editPersonnelModal').modal('hide');
    refreshPersonnelTable();
  }, 'json');
});

$('#deletePersonnelForm').on('submit', function(e) {
  e.preventDefault();
  const id = $('#deletePersonnelID').val();
  $.post('libs/php/deletePersonnelByID.php', { id }, function() {
    $('#deletePersonnelModal').modal('hide');
    refreshPersonnelTable();
  }, 'json');
});

// Department forms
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
        refreshDepartmentTable();
      }
    }
  });
});

$('#editDepartmentForm').on('submit', function(e) {
  e.preventDefault();
  const payload = {
    id: $('#editDepartmentID').val(),
    name: $('#editDepartmentName').val(),
    locationID: $('#editDepartmentLocation').val()
  };
  $.post('libs/php/updateDepartment.php', payload, function() {
    $('#editDepartmentModal').modal('hide');
    refreshDepartmentTable();
  }, 'json');
});

$('#deleteDepartmentForm').on('submit', function(e) {
  e.preventDefault();
  const id = $('#deleteDepartmentID').val();
  console.log('Attempting to delete department ID:', id);
  
  $.post('libs/php/deleteDepartmentByID.php', { id }, function(result) {
    console.log('Delete response:', result);
    if (result && result.status && result.status.code === "200") {
      $('#areYouSureDeleteDepartmentModal').modal('hide');
      refreshDepartmentTable();
    } else {
      console.error('Delete failed:', result);
      alert('Failed to delete department');
    }
  }, 'json').fail(function(xhr, status, error) {
    console.error('AJAX error:', status, error);
    alert('Error communicating with server');
  });
});

// Location forms
$("#addLocationForm").on("submit", function (e) {
  e.preventDefault();
  $.ajax({
    url: "libs/php/insertLocation.php",
    type: "POST",
    dataType: "json",
    data: { name: $("#addLocationName").val() },
    success: function (result) {
      if (result.status.code === "200") {
        $("#addLocationModal").modal("hide");
        refreshLocationTable();
      }
    }
  });
});

$('#editLocationForm').on('submit', function(e) {
  e.preventDefault();
  const payload = {
    id: $('#editLocationID').val(),
    name: $('#editLocationName').val()
  };
  $.post('libs/php/updateLocation.php', payload, function() {
    $('#editLocationModal').modal('hide');
    refreshLocationTable();
  }, 'json');
});

$("#deleteLocationForm").on("submit", function (e) {
  e.preventDefault();
  const locId = $("#deleteLocationID").val();
  $.ajax({
    url: "libs/php/deleteLocationByID.php",
    method: "POST",
    dataType: "json",
    data: { id: locId },
    success: function() {
      $(`.deleteLocationBtn[data-id="${locId}"]`).closest("tr").fadeOut(200, function () {
        $(this).remove();
      });
      $("#areYouSureDeleteLocationModal").modal("hide");
    }
  });
});

// ============================================================================
// ADD BUTTON FUNCTIONALITY
// ============================================================================

$(document).on("click", "#addBtn", function(){
  const activeTabId = $(".nav-link.active").attr("id");
  const modalFor = {
    personnelBtn: "#addPersonnelModal",
    departmentsBtn: "#addDepartmentModal",
    locationsBtn: "#addLocationModal"
  };
  
  const whichModal = modalFor[activeTabId];
  if (whichModal) {
    $(whichModal).modal("show");
  }
});

// ============================================================================
// INITIALIZATION
// ============================================================================

$(document).ready(function () {
  // Load initial data
  refreshPersonnelTable();
  refreshDepartmentTable();
  refreshLocationTable();

  // Setup filter button state management
  $('button[data-bs-toggle="tab"]').on('shown.bs.tab', function(e) {
    const isPersonnel = e.target.id === 'personnelBtn';
    $('#filterBtn').prop('disabled', !isPersonnel);
  });

  // Initial filter button state
  const startPersonnel = $('#personnelBtn').hasClass('active');
  $('#filterBtn').prop('disabled', !startPersonnel);
});
