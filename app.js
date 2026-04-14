// Sakuraxy frontend logic
const firebaseConfig = {
  apiKey: "AIzaSyBRQAuxzGSSTY1rORRNceev_Tn0wMkVY-Y",
  authDomain: "sakuraxy-dca51.firebaseapp.com",
  databaseURL: "https://sakuraxy-dca51-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "sakuraxy-dca51",
  storageBucket: "sakuraxy-dca51.firebasestorage.app",
  messagingSenderId: "637294632962",
  appId: "1:637294632962:web:53240cb5cca47d8aeec71b",
  measurementId: "G-GTWG2L1DPW"
};

const DATABASE_URL_CANDIDATES = [
  firebaseConfig.databaseURL,
  `https://${firebaseConfig.projectId}-default-rtdb.firebaseio.com`,
  `https://${firebaseConfig.projectId}-default-rtdb.asia-southeast1.firebasedatabase.app`,
  `https://${firebaseConfig.projectId}-default-rtdb.asia-south1.firebasedatabase.app`
].filter(Boolean);

// Demo-only privileged credentials for local prototyping.
const ACCESS_CREDENTIALS = {
  admin: {
    username: "admin",
    passwordHash: hashPassword("sakuraxy123"),
    label: "Admin",
    dashboardName: "Life Scan X Admin"
  },
  owner: {
    username: "aloo",
    passwordHash: hashPassword("aloo"),
    label: "Owner",
    dashboardName: "Life Scan X Owner"
  }
};

const STORAGE_KEY = "sakuraxy_demo_db";
const ADMIN_SESSION_KEY = "sakuraxy_admin_session";
const ADMIN_SESSION_ROLE_KEY = "sakuraxy_admin_role";
const SHEET_IMPORT_URL_KEY = "sakuraxy_sheet_import_url";
const scriptLoadCache = {};

const LIBRARY_SOURCES = {
  qr: [
    "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
    "https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js"
  ],
  scanner: [
    "https://unpkg.com/html5-qrcode",
    "https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js"
  ]
};

const appState = {
  db: null,
  firebaseReady: false,
  firebaseDatabaseURL: "",
  listenersBound: false,
  adminLoggedIn: false,
  adminRole: "",
  studentSessionId: "",
  activeStudent: null,
  meta: {
    lastStudentNumber: 1040,
    priorityStudentId: "",
    priorityUpdatedAt: ""
  },
  incident: {
    status: "standby",
    startedAt: "",
    updatedAt: "",
    source: "",
    checklist: createDefaultChecklistState(),
    notes: "",
    savedAt: "",
    lastLogId: ""
  },
  views: {
    requestsSearch: "",
    requestsStatus: "all",
    requestsPage: 1,
    requestsPageSize: 8,
    studentsSearch: "",
    studentsClass: "all",
    studentsBlood: "all",
    studentsPage: 1,
    studentsPageSize: 12
  },
  studentIndex: {
    byId: Object.create(null),
    byPhone: Object.create(null),
    byName: Object.create(null)
  },
  requests: [],
  students: [],
  scanner: null,
  scannerActive: false,
  lastScanValue: ""
};

const dom = {};
let chatbaseIdentifyInFlight = false;

document.addEventListener("DOMContentLoaded", () => {
  void initApp();
});

async function initApp() {
  cacheDom();
  dom.sheetImportUrl.value = window.localStorage.getItem(SHEET_IMPORT_URL_KEY) || "";
  appState.firebaseReady = await initializeFirebase();
  bindEvents();
  restoreAdminSession();
  updateStorageModeUI();
  renderPriorityPatient();
  renderOwnerTools();
  renderStudentEditPanel(null);
  renderEmergencyRecord();
  renderIncidentConsole();
  renderChecklistState();
  buildDnaBackground();
  startPetalAnimation();
  initRevealObserver();
  seedChatbot();
  initializeDataLayer();
}

function cacheDom() {
  dom.siteHeader = document.querySelector(".site-header");
  dom.menuToggle = document.getElementById("menuToggle");
  dom.mainNav = document.getElementById("mainNav");
  dom.requestForm = document.getElementById("requestForm");
  dom.requestStatus = document.getElementById("requestStatus");
  dom.heroLookupForm = document.getElementById("heroLookupForm");
  dom.heroLookupInput = document.getElementById("heroLookupInput");
  dom.heroLookupStatus = document.getElementById("heroLookupStatus");
  dom.copySupportBtn = document.getElementById("copySupportBtn");
  dom.studentLoginForm = document.getElementById("studentLoginForm");
  dom.studentLoginStatus = document.getElementById("studentLoginStatus");
  dom.studentProfileOutput = document.getElementById("studentProfileOutput");
  dom.studentEditPanel = document.getElementById("studentEditPanel");
  dom.studentEditForm = document.getElementById("studentEditForm");
  dom.studentEditStatus = document.getElementById("studentEditStatus");
  dom.studentEditId = document.getElementById("studentEditId");
  dom.studentEditName = document.getElementById("studentEditName");
  dom.studentEditClass = document.getElementById("studentEditClass");
  dom.studentEditBloodGroup = document.getElementById("studentEditBloodGroup");
  dom.studentEditCondition = document.getElementById("studentEditCondition");
  dom.studentEditPersonalPhone = document.getElementById("studentEditPersonalPhone");
  dom.studentEditAddress = document.getElementById("studentEditAddress");
  dom.studentEditFatherName = document.getElementById("studentEditFatherName");
  dom.studentEditFatherPhone = document.getElementById("studentEditFatherPhone");
  dom.studentEditMotherName = document.getElementById("studentEditMotherName");
  dom.studentEditMotherPhone = document.getElementById("studentEditMotherPhone");
  dom.adminLoginForm = document.getElementById("adminLoginForm");
  dom.adminRole = document.getElementById("adminRole");
  dom.adminLogoutBtn = document.getElementById("adminLogoutBtn");
  dom.adminStatus = document.getElementById("adminStatus");
  dom.adminDashboard = document.getElementById("adminDashboard");
  dom.requestsList = document.getElementById("requestsList");
  dom.requestsSearchInput = document.getElementById("requestsSearchInput");
  dom.requestsStatusFilter = document.getElementById("requestsStatusFilter");
  dom.requestsResultsMeta = document.getElementById("requestsResultsMeta");
  dom.requestsPrevBtn = document.getElementById("requestsPrevBtn");
  dom.requestsNextBtn = document.getElementById("requestsNextBtn");
  dom.requestsPageInfo = document.getElementById("requestsPageInfo");
  dom.studentsList = document.getElementById("studentsList");
  dom.studentsSearchInput = document.getElementById("studentsSearchInput");
  dom.studentsClassFilter = document.getElementById("studentsClassFilter");
  dom.studentsBloodFilter = document.getElementById("studentsBloodFilter");
  dom.studentsPageSize = document.getElementById("studentsPageSize");
  dom.clearStudentFiltersBtn = document.getElementById("clearStudentFiltersBtn");
  dom.studentsResultsMeta = document.getElementById("studentsResultsMeta");
  dom.studentsPrevBtn = document.getElementById("studentsPrevBtn");
  dom.studentsNextBtn = document.getElementById("studentsNextBtn");
  dom.studentsPageInfo = document.getElementById("studentsPageInfo");
  dom.pendingCount = document.getElementById("pendingCount");
  dom.approvedCount = document.getElementById("approvedCount");
  dom.firebaseMode = document.getElementById("firebaseMode");
  dom.prioritySummaryName = document.getElementById("prioritySummaryName");
  dom.currentAccessRole = document.getElementById("currentAccessRole");
  dom.ownerTools = document.getElementById("ownerTools");
  dom.ownerExportBtn = document.getElementById("ownerExportBtn");
  dom.openPriorityBtn = document.getElementById("openPriorityBtn");
  dom.clearPriorityBtn = document.getElementById("clearPriorityBtn");
  dom.sheetImportUrl = document.getElementById("sheetImportUrl");
  dom.importSheetBtn = document.getElementById("importSheetBtn");
  dom.sheetImportStatus = document.getElementById("sheetImportStatus");
  dom.ownerToolsStatus = document.getElementById("ownerToolsStatus");
  dom.qrStudentId = document.getElementById("qrStudentId");
  dom.generateQrBtn = document.getElementById("generateQrBtn");
  dom.qrCodeBox = document.getElementById("qrCodeBox");
  dom.qrCodeText = document.getElementById("qrCodeText");
  dom.startScannerBtn = document.getElementById("startScannerBtn");
  dom.stopScannerBtn = document.getElementById("stopScannerBtn");
  dom.lookupForm = document.getElementById("lookupForm");
  dom.lookupInput = document.getElementById("lookupInput");
  dom.clearLookupBtn = document.getElementById("clearLookupBtn");
  dom.lookupResult = document.getElementById("lookupResult");
  dom.scanResult = document.getElementById("scanResult");
  dom.panicButton = document.getElementById("panicButton");
  dom.emergencyRecordOutput = document.getElementById("emergencyRecordOutput");
  dom.incidentConsole = document.getElementById("incidentConsole");
  dom.incidentStatusBadge = document.getElementById("incidentStatusBadge");
  dom.incidentMeta = document.getElementById("incidentMeta");
  dom.responseChecks = Array.from(document.querySelectorAll(".response-check"));
  dom.incidentNotes = document.getElementById("incidentNotes");
  dom.saveIncidentBtn = document.getElementById("saveIncidentBtn");
  dom.incidentSaveStatus = document.getElementById("incidentSaveStatus");
  dom.resetChecklistBtn = document.getElementById("resetChecklistBtn");
  dom.chatMessages = document.getElementById("chatMessages");
  dom.chatForm = document.getElementById("chatForm");
  dom.chatInput = document.getElementById("chatInput");
  dom.openChatbaseBtn = document.getElementById("openChatbaseBtn");
  dom.petalLayer = document.getElementById("petalLayer");
  dom.dnaBackground = document.getElementById("dnaBackground");
  dom.toastContainer = document.getElementById("toastContainer");
  dom.priorityPatientName = document.getElementById("priorityPatientName");
  dom.priorityPatientDetails = document.getElementById("priorityPatientDetails");
}

function bindEvents() {
  dom.menuToggle.addEventListener("click", () => {
    dom.siteHeader.classList.toggle("nav-open");
  });

  dom.mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      dom.siteHeader.classList.remove("nav-open");
    });
  });

  dom.requestForm.addEventListener("submit", handleRequestSubmit);
  dom.heroLookupForm.addEventListener("submit", handleHeroLookup);
  dom.copySupportBtn.addEventListener("click", copySupportNumber);
  dom.studentLoginForm.addEventListener("submit", handleStudentLogin);
  dom.studentEditForm.addEventListener("submit", handleStudentEditSubmit);
  dom.adminLoginForm.addEventListener("submit", handleAdminLogin);
  dom.adminLogoutBtn.addEventListener("click", logoutAdmin);
  dom.ownerExportBtn.addEventListener("click", exportStudentsCsv);
  dom.openPriorityBtn.addEventListener("click", openPriorityRecord);
  dom.clearPriorityBtn.addEventListener("click", clearPriorityStudent);
  dom.importSheetBtn.addEventListener("click", importStudentsFromSheet);
  dom.requestsSearchInput.addEventListener("input", handleRequestFiltersChange);
  dom.requestsStatusFilter.addEventListener("change", handleRequestFiltersChange);
  dom.requestsPrevBtn.addEventListener("click", () => changeRequestsPage(-1));
  dom.requestsNextBtn.addEventListener("click", () => changeRequestsPage(1));
  dom.studentsSearchInput.addEventListener("input", handleStudentFiltersChange);
  dom.studentsClassFilter.addEventListener("change", handleStudentFiltersChange);
  dom.studentsBloodFilter.addEventListener("change", handleStudentFiltersChange);
  dom.studentsPageSize.addEventListener("change", handleStudentFiltersChange);
  dom.clearStudentFiltersBtn.addEventListener("click", clearStudentFilters);
  dom.studentsPrevBtn.addEventListener("click", () => changeStudentsPage(-1));
  dom.studentsNextBtn.addEventListener("click", () => changeStudentsPage(1));
  dom.generateQrBtn.addEventListener("click", generateStudentQr);
  dom.startScannerBtn.addEventListener("click", startQrScanner);
  dom.stopScannerBtn.addEventListener("click", stopQrScanner);
  dom.lookupForm.addEventListener("submit", handleManualLookup);
  dom.clearLookupBtn.addEventListener("click", clearManualLookup);
  dom.panicButton.addEventListener("click", callEmergencyServices);
  dom.incidentConsole.addEventListener("click", handleIncidentConsoleAction);
  dom.responseChecks.forEach((checkbox) => checkbox.addEventListener("change", handleChecklistInputChange));
  dom.incidentNotes.addEventListener("input", handleChecklistInputChange);
  dom.saveIncidentBtn.addEventListener("click", saveIncidentLog);
  dom.resetChecklistBtn.addEventListener("click", resetChecklist);
  dom.chatForm.addEventListener("submit", handleChatSubmit);
  dom.openChatbaseBtn.addEventListener("click", openChatbaseWidget);

  document.querySelectorAll(".quick-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const prompt = chip.dataset.prompt || chip.textContent.trim();
      sendChat(prompt);
    });
  });

  dom.requestsList.addEventListener("click", handleDashboardAction);
  dom.studentsList.addEventListener("click", handleDashboardAction);
  dom.studentProfileOutput.addEventListener("click", handleProfileAction);
  dom.scanResult.addEventListener("click", handleProfileAction);
  dom.lookupResult.addEventListener("click", handleProfileAction);
  dom.emergencyRecordOutput.addEventListener("click", handleProfileAction);
}

async function initializeFirebase() {
  if (typeof window.firebase === "undefined") {
    return false;
  }

  try {
    if (!window.firebase.apps.length) {
      window.firebase.initializeApp({
        ...firebaseConfig,
        databaseURL: firebaseConfig.databaseURL || undefined
      });
    }

    if (window.firebase.analytics) {
      try {
        window.firebase.analytics();
      } catch (error) {
        console.warn("Firebase analytics skipped:", error);
      }
    }
  } catch (error) {
    console.error("Firebase initialization failed:", error);
    showToast("Firebase could not start, so local demo storage is active.");
    return false;
  }

  for (let index = 0; index < DATABASE_URL_CANDIDATES.length; index += 1) {
    const candidateURL = DATABASE_URL_CANDIDATES[index];
    const appName = `sakuraxy-rtdb-${index}`;
    let candidateApp = null;

    try {
      const candidateReachable = await probeDatabaseURL(candidateURL);
      if (!candidateReachable) {
        continue;
      }

      candidateApp = window.firebase.apps.find((app) => app.name === appName)
        || window.firebase.initializeApp({
          ...firebaseConfig,
          databaseURL: candidateURL
        }, appName);

      const db = candidateApp.database();
      appState.db = db;
      appState.firebaseDatabaseURL = candidateURL;
      return true;
    } catch (error) {
      console.warn(`Firebase RTDB probe failed for ${candidateURL}`, error);
      if (candidateApp) {
        try {
          await candidateApp.delete();
        } catch (deleteError) {
          console.warn("Firebase probe app cleanup skipped:", deleteError);
        }
      }
    }
  }

  console.warn("Firebase Realtime Database URL could not be resolved. Falling back to local storage.");
  return false;
}

function initializeDataLayer() {
  if (appState.firebaseReady) {
    bindRealtimeListeners();
  } else {
    refreshLocalData();
  }
}

function bindRealtimeListeners() {
  if (appState.listenersBound) {
    return;
  }

  appState.db.ref("requests").on("value", (snapshot) => {
    appState.requests = snapshotToArray(snapshot, "requestId");
    renderRequests();
    updateSummary();
  }, (error) => {
    console.error("Firebase requests listener failed:", error);
    appState.firebaseReady = false;
    updateStorageModeUI();
    refreshLocalData();
  });

  appState.db.ref("students").on("value", (snapshot) => {
    appState.students = snapshotToArray(snapshot, "studentId");
    rebuildStudentIndex();
    renderStudents();
    updateSummary();
    hydrateSessionViews();
  }, (error) => {
    console.error("Firebase students listener failed:", error);
    appState.firebaseReady = false;
    updateStorageModeUI();
    refreshLocalData();
  });

  appState.db.ref("meta").on("value", (snapshot) => {
    appState.meta = normalizeMeta(snapshot.val());
    renderPriorityPatient();
    updateSummary();
    hydrateSessionViews();
  }, (error) => {
    console.error("Firebase meta listener failed:", error);
  });

  appState.listenersBound = true;
}

async function refreshLocalData() {
  appState.requests = await storageService.getRequests();
  appState.students = await storageService.getStudents();
  appState.meta = normalizeMeta(await storageService.getMeta());
  rebuildStudentIndex();
  renderRequests();
  renderStudents();
  updateSummary();
  hydrateSessionViews();
}

async function handleHeroLookup(event) {
  event.preventDefault();
  const query = cleanText(dom.heroLookupInput.value);

  if (!query) {
    dom.heroLookupStatus.textContent = "Enter a student ID or emergency phone number first.";
    return;
  }

  const student = await findStudentByQuery(query);
  if (!student) {
    dom.heroLookupStatus.textContent = `No approved student found for "${query}".`;
    showToast("No matching student record found.");
    return;
  }

  setActiveStudent(student, "quick lookup");
  dom.heroLookupStatus.textContent = `${student.name} found. Emergency card updated below.`;
  dom.lookupInput.value = query;
  dom.lookupResult.innerHTML = createStudentProfileMarkup(student, true, true);
  document.getElementById("emergency").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function handleManualLookup(event) {
  event.preventDefault();
  const query = cleanText(dom.lookupInput.value);

  if (!query) {
    dom.lookupResult.innerHTML = "Enter a student ID or emergency phone number to search.";
    return;
  }

  const student = await findStudentByQuery(query);
  if (!student) {
    dom.lookupResult.innerHTML = `<article class="profile-card"><p><strong>Search:</strong> ${escapeHtml(query)}</p><p>No approved student record matched this search.</p></article>`;
    showToast("No matching student record found.");
    return;
  }

  setActiveStudent(student, "manual lookup");
  dom.lookupResult.innerHTML = createStudentProfileMarkup(student, true, true);
  showToast(`Record opened for ${student.name}.`);
}

function clearManualLookup() {
  dom.lookupInput.value = "";
  dom.lookupResult.innerHTML = "Search results will appear here with emergency-ready actions.";
}

async function handleRequestSubmit(event) {
  event.preventDefault();

  const formData = new FormData(dom.requestForm);
  const record = {
    requestId: createRequestId(),
    name: cleanText(formData.get("name")),
    class: cleanText(formData.get("class")),
    bloodGroup: cleanText(formData.get("bloodGroup")),
    condition: cleanText(formData.get("condition")),
    personalPhone: cleanText(formData.get("personalPhone")),
    address: cleanText(formData.get("address")),
    fatherName: cleanText(formData.get("fatherName")),
    fatherPhone: cleanText(formData.get("fatherPhone")),
    motherName: cleanText(formData.get("motherName")),
    motherPhone: cleanText(formData.get("motherPhone")),
    passwordHash: hashPassword(cleanText(formData.get("password"))),
    status: "pending",
    submittedAt: new Date().toISOString()
  };

  try {
    await storageService.saveRequest(record);
    dom.requestForm.reset();
    dom.requestStatus.textContent = `Request submitted successfully. Request ID: ${record.requestId}`;
    showToast(`Request ${record.requestId} stored successfully.`);

    if (!appState.firebaseReady) {
      await refreshLocalData();
    }
  } catch (error) {
    console.error("Request submit failed:", error);
    const message = String(error && (error.message || error.code) || "").toLowerCase();
    dom.requestStatus.textContent = message.includes("permission")
      ? "Firebase blocked the write. Check your Realtime Database rules."
      : "Unable to save request. Please try again.";
    showToast("Request could not be saved.");
  }
}

async function handleStudentLogin(event) {
  event.preventDefault();

  const studentId = cleanText(document.getElementById("studentLoginId").value).toUpperCase();
  const password = cleanText(document.getElementById("studentLoginPassword").value);

  try {
    const student = await storageService.getStudentById(studentId);

    if (!student || student.passwordHash !== hashPassword(password)) {
      appState.studentSessionId = "";
      dom.studentLoginStatus.textContent = "Invalid student ID or password.";
      dom.studentProfileOutput.innerHTML = "No matching student record found.";
      renderStudentEditPanel(null);
      showToast("Student login failed.");
      return;
    }

    appState.studentSessionId = student.studentId;
    dom.studentLoginStatus.textContent = `Welcome back, ${student.name}. Your emergency profile is ready.`;
    setActiveStudent(student, "student login");
    dom.studentProfileOutput.innerHTML = createStudentProfileMarkup(student, true, true);
    renderStudentEditPanel(student);
    identifyChatbaseUser({
      user_id: student.studentId,
      name: student.name,
      phonenumber: student.personalPhone || "",
      custom_attributes: {
        role: "student",
        class: student.class,
        blood_group: student.bloodGroup
      }
    });
    showToast(`Student profile loaded for ${student.name}.`);
  } catch (error) {
    console.error("Student login failed:", error);
    appState.studentSessionId = "";
    dom.studentLoginStatus.textContent = "Student login failed. Please try again.";
    renderStudentEditPanel(null);
    showToast("Student login failed.");
  }
}

async function handleStudentEditSubmit(event) {
  event.preventDefault();

  const studentId = cleanText(dom.studentEditId.value || appState.studentSessionId).toUpperCase();
  if (!studentId) {
    showToast("Student session expired. Please log in again.");
    renderStudentEditPanel(null);
    return;
  }

  const existingStudent = await storageService.getStudentById(studentId);
  if (!existingStudent) {
    dom.studentEditStatus.textContent = "Student record not found. Please log in again.";
    showToast("Student record not found.");
    return;
  }

  const updates = {
    name: cleanText(dom.studentEditName.value),
    class: cleanText(dom.studentEditClass.value),
    bloodGroup: cleanText(dom.studentEditBloodGroup.value),
    condition: cleanText(dom.studentEditCondition.value),
    personalPhone: cleanText(dom.studentEditPersonalPhone.value),
    address: cleanText(dom.studentEditAddress.value),
    fatherName: cleanText(dom.studentEditFatherName.value),
    fatherPhone: cleanText(dom.studentEditFatherPhone.value),
    motherName: cleanText(dom.studentEditMotherName.value),
    motherPhone: cleanText(dom.studentEditMotherPhone.value),
    updatedAt: new Date().toISOString()
  };
  const healthChanges = getHealthChangeSummary(existingStudent, updates);

  try {
    await storageService.updateStudent(studentId, updates);

    if (!appState.firebaseReady) {
      await refreshLocalData();
    }

    const updatedStudent = {
      ...existingStudent,
      ...updates
    };

    syncStudentInState(updatedStudent);
    appState.studentSessionId = studentId;
    dom.studentProfileOutput.innerHTML = createStudentProfileMarkup(updatedStudent, true, true);
    renderStudentEditPanel(updatedStudent);

    if (appState.activeStudent && appState.activeStudent.studentId === studentId) {
      setActiveStudent(updatedStudent, "student self update");
    }

    if (healthChanges.length) {
      await storageService.saveHealthUpdate({
        updateId: createHealthUpdateId(),
        studentId: updatedStudent.studentId,
        studentName: updatedStudent.name,
        changedAt: new Date().toISOString(),
        changedBy: "student",
        changes: healthChanges
      });
      notifyParentsOfHealthChange(updatedStudent, healthChanges);
      dom.studentEditStatus.textContent = "Your medical profile was updated. A parent health-update message has been prepared.";
    } else {
      dom.studentEditStatus.textContent = "Your profile has been updated successfully.";
    }

    dom.studentLoginStatus.textContent = `Saved changes for ${updatedStudent.name}.`;
    renderPriorityPatient();
    showToast("Student data updated.");
  } catch (error) {
    console.error("Student update failed:", error);
    dom.studentEditStatus.textContent = "Unable to update your record right now.";
    showToast("Student update failed.");
  }
}

function handleAdminLogin(event) {
  event.preventDefault();

  const selectedRole = cleanText(dom.adminRole.value).toLowerCase();
  const username = cleanText(document.getElementById("adminUsername").value);
  const password = cleanText(document.getElementById("adminPassword").value);
  const credentials = ACCESS_CREDENTIALS[selectedRole];

  if (credentials && username === credentials.username && hashPassword(password) === credentials.passwordHash) {
    applyPrivilegedSession(selectedRole);
    showToast(`${credentials.label} dashboard unlocked.`);
    return;
  }

  appState.adminLoggedIn = false;
  appState.adminRole = "";
  window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
  window.sessionStorage.removeItem(ADMIN_SESSION_ROLE_KEY);
  updateAdminUI();
  dom.adminStatus.textContent = `Invalid ${selectedRole || "admin"} credentials.`;
  showToast("Login failed.");
}

function logoutAdmin() {
  appState.adminLoggedIn = false;
  appState.adminRole = "";
  window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
  window.sessionStorage.removeItem(ADMIN_SESSION_ROLE_KEY);
  updateAdminUI();
  resetChatbaseUser();
  showToast("Privileged session closed.");
}

function restoreAdminSession() {
  const storedRole = cleanText(window.sessionStorage.getItem(ADMIN_SESSION_ROLE_KEY)).toLowerCase();
  appState.adminLoggedIn = window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
  appState.adminRole = ACCESS_CREDENTIALS[storedRole] ? storedRole : "";
  if (appState.adminLoggedIn && !appState.adminRole) {
    appState.adminLoggedIn = false;
  }

  updateAdminUI();

  if (appState.adminLoggedIn) {
    identifyPrivilegedUser(appState.adminRole);
  }
}

function updateAdminUI() {
  dom.adminDashboard.classList.toggle("locked", !appState.adminLoggedIn);
  dom.adminDashboard.classList.toggle("unlocked", appState.adminLoggedIn);
  const currentRole = appState.adminRole && ACCESS_CREDENTIALS[appState.adminRole]
    ? ACCESS_CREDENTIALS[appState.adminRole]
    : null;

  if (dom.adminRole) {
    dom.adminRole.value = currentRole ? appState.adminRole : "admin";
  }

  dom.currentAccessRole.textContent = currentRole ? currentRole.label : "Guest";
  dom.adminStatus.textContent = appState.adminLoggedIn
    ? `Authenticated as ${currentRole.label}. Requests and database are unlocked.`
    : "Authorized access only.";

  renderOwnerTools();
  renderRequests();
  renderStudents();
  hydrateSessionViews();
}

function applyPrivilegedSession(role) {
  const accessConfig = ACCESS_CREDENTIALS[role];
  if (!accessConfig) {
    return;
  }

  appState.adminLoggedIn = true;
  appState.adminRole = role;
  window.sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
  window.sessionStorage.setItem(ADMIN_SESSION_ROLE_KEY, role);
  updateAdminUI();
  identifyPrivilegedUser(role);
}

function identifyPrivilegedUser(role) {
  const accessConfig = ACCESS_CREDENTIALS[role];
  if (!accessConfig) {
    return;
  }

  identifyChatbaseUser({
    user_id: `${role}-dashboard`,
    name: accessConfig.dashboardName,
    custom_attributes: {
      role
    }
  });
}

async function handleDashboardAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button || !appState.adminLoggedIn) {
    return;
  }

  const action = button.dataset.action;
  const requestId = button.dataset.requestId;
  const studentId = button.dataset.studentId;

  try {
    if (action === "approve-request" && requestId) {
      await approveRequest(requestId);
    }

    if (action === "reject-request" && requestId) {
      await rejectRequest(requestId);
    }

    if (action === "inform-parents") {
      const record = findRecord(requestId, studentId);
      informParents(record);
    }

    if (action === "message-father") {
      const record = findRecord(requestId, studentId);
      messageParent(record, "father", "alert");
    }

    if (action === "message-mother") {
      const record = findRecord(requestId, studentId);
      messageParent(record, "mother", "alert");
    }

    if (action === "message-stable") {
      const record = findRecord(requestId, studentId);
      sendStableUpdate(record);
    }

    if (action === "message-pickup") {
      const record = findRecord(requestId, studentId);
      requestImmediatePickup(record);
    }

    if (action === "call-parents") {
      const record = findRecord(requestId, studentId);
      callParents(record);
    }

    if (action === "generate-qr") {
      const record = findRecord(requestId, studentId);
      prefillQr(record?.studentId || "");
    }

    if (action === "activate-emergency") {
      const record = findRecord(requestId, studentId);
      if (record) {
        setActiveStudent(record, "dashboard");
        showToast(`${record.name} pinned to emergency card.`);
        document.getElementById("emergency").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    if (action === "print-card") {
      const record = findRecord(requestId, studentId);
      if (record) {
        printStudentCard(record);
      }
    }

    if (action === "copy-contacts") {
      const record = findRecord(requestId, studentId);
      if (record) {
        await copyContacts(record);
      }
    }

    if (action === "call-support") {
      callNumber("8007545811");
    }

    if (action === "set-priority") {
      await setPriorityStudent(studentId);
    }

    if (action === "clear-priority") {
      await clearPriorityStudent();
    }
  } catch (error) {
    console.error("Dashboard action failed:", error);
    showToast("That action could not be completed.");
  }
}

async function handleProfileAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const studentId = button.dataset.studentId || "";
  const student = studentId ? await storageService.getStudentById(studentId) : null;

  if (action === "generate-qr") {
    prefillQr(studentId);
    return;
  }

  if (!student) {
    showToast("Student record unavailable.");
    return;
  }

  if (action === "activate-emergency") {
    setActiveStudent(student, "profile");
    showToast(`${student.name} pinned to emergency card.`);
    document.getElementById("emergency").scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  if (action === "message-stable") {
    sendStableUpdate(student);
    return;
  }

  if (action === "message-father") {
    messageParent(student, "father", "alert");
    return;
  }

  if (action === "message-mother") {
    messageParent(student, "mother", "alert");
    return;
  }

  if (action === "message-pickup") {
    requestImmediatePickup(student);
    return;
  }

  if (action === "set-priority") {
    await setPriorityStudent(student.studentId);
    return;
  }

  if (action === "clear-priority") {
    await clearPriorityStudent();
    return;
  }

  if (action === "call-father") {
    callNumber(student.fatherPhone);
    return;
  }

  if (action === "call-mother") {
    callNumber(student.motherPhone);
    return;
  }

  if (action === "call-student") {
    callNumber(student.personalPhone);
    return;
  }

  if (action === "copy-contacts") {
    await copyContacts(student);
    return;
  }

  if (action === "print-card") {
    printStudentCard(student);
    return;
  }

  if (action === "call-support") {
    callNumber("8007545811");
  }
}

async function approveRequest(requestId) {
  const request = appState.requests.find((item) => item.requestId === requestId);

  if (!request) {
    showToast("Request not found.");
    return;
  }

  const newStudentId = await storageService.nextStudentId();
  const now = new Date().toISOString();
  const studentRecord = {
    studentId: newStudentId,
    name: request.name,
    class: request.class,
    bloodGroup: request.bloodGroup,
    condition: request.condition,
    personalPhone: request.personalPhone || "",
    address: request.address || "",
    fatherName: request.fatherName,
    fatherPhone: request.fatherPhone,
    motherName: request.motherName,
    motherPhone: request.motherPhone,
    passwordHash: request.passwordHash,
    approvedAt: now,
    sourceRequestId: request.requestId
  };

  await storageService.saveStudent(studentRecord);
  await storageService.updateRequest(requestId, {
    status: "approved",
    approvedAt: now,
    studentId: newStudentId
  });

  if (!appState.firebaseReady) {
    await refreshLocalData();
  }

  showToast(`Approved. Student ID issued: ${newStudentId}`);
}

async function rejectRequest(requestId) {
  await storageService.updateRequest(requestId, {
    status: "rejected",
    rejectedAt: new Date().toISOString()
  });

  if (!appState.firebaseReady) {
    await refreshLocalData();
  }

  showToast(`Request ${requestId} rejected.`);
}

function renderRequests() {
  if (!appState.adminLoggedIn) {
    dom.requestsList.innerHTML = "Login to review student requests.";
    dom.requestsResultsMeta.textContent = "Login to search and review incoming requests.";
    dom.requestsPageInfo.textContent = "Page 1 of 1";
    dom.requestsPrevBtn.disabled = true;
    dom.requestsNextBtn.disabled = true;
    return;
  }

  const orderedRequests = [...appState.requests].sort((a, b) => {
    const statusWeight = { pending: 0, approved: 1, rejected: 2 };
    return (statusWeight[a.status] ?? 9) - (statusWeight[b.status] ?? 9);
  });
  const requestsSearch = appState.views.requestsSearch.toLowerCase();
  const filteredRequests = orderedRequests.filter((request) => {
    const matchesStatus = appState.views.requestsStatus === "all" || request.status === appState.views.requestsStatus;
    if (!matchesStatus) {
      return false;
    }

    if (!requestsSearch) {
      return true;
    }

    const haystack = [
      request.requestId,
      request.name,
      request.personalPhone,
      request.fatherPhone,
      request.motherPhone,
      request.address
    ].join(" ").toLowerCase();

    return haystack.includes(requestsSearch);
  });
  const paginated = paginateItems(filteredRequests, appState.views.requestsPage, appState.views.requestsPageSize);
  appState.views.requestsPage = paginated.currentPage;
  dom.requestsPageInfo.textContent = `Page ${paginated.currentPage} of ${paginated.totalPages}`;
  dom.requestsPrevBtn.disabled = paginated.currentPage <= 1;
  dom.requestsNextBtn.disabled = paginated.currentPage >= paginated.totalPages;

  if (!filteredRequests.length) {
    dom.requestsList.innerHTML = requestsSearch || appState.views.requestsStatus !== "all"
      ? "No requests matched the current search or status filter."
      : "No requests available yet.";
    dom.requestsResultsMeta.textContent = requestsSearch || appState.views.requestsStatus !== "all"
      ? "No requests matched the current search or status filter."
      : "No requests available yet.";
    return;
  }

  dom.requestsResultsMeta.textContent = `Showing ${paginated.startIndex + 1}-${paginated.endIndex} of ${paginated.totalItems} requests.`;

  dom.requestsList.innerHTML = paginated.items.map((request) => {
    return `
      <article class="data-card">
        <div class="panel-header">
          <div>
            <h4>${escapeHtml(request.name)}</h4>
            <p>${escapeHtml(request.requestId)} | Submitted ${formatDate(request.submittedAt)}</p>
          </div>
          <span class="status-badge status-${escapeHtml(request.status)}">${escapeHtml(request.status)}</span>
        </div>
        <div class="data-row">
          <span class="pill">Class ${escapeHtml(request.class)}</span>
          <span class="pill">${escapeHtml(request.bloodGroup)}</span>
          ${request.studentId ? `<span class="pill pill-accent">${escapeHtml(request.studentId)}</span>` : ""}
        </div>
        <p><strong>Condition:</strong> ${escapeHtml(request.condition)}</p>
        <p><strong>Personal Phone:</strong> ${escapeHtml(request.personalPhone || "Not provided")}</p>
        <p><strong>Address:</strong> ${escapeHtml(request.address || "Not provided")}</p>
        <p><strong>Father Name:</strong> ${escapeHtml(request.fatherName || "Not provided")}</p>
        <p><strong>Emergency No. 1:</strong> ${escapeHtml(request.fatherPhone || "Not provided")}</p>
        <p><strong>Mother Name:</strong> ${escapeHtml(request.motherName || "Not provided")}</p>
        <p><strong>Emergency No. 2:</strong> ${escapeHtml(request.motherPhone || "Not provided")}</p>
        <div class="card-actions">
          ${request.status === "pending" ? `<button class="action-btn action-approve" data-action="approve-request" data-request-id="${escapeHtml(request.requestId)}">Approve</button>` : ""}
          ${request.status === "pending" ? `<button class="action-btn action-reject" data-action="reject-request" data-request-id="${escapeHtml(request.requestId)}">Reject</button>` : ""}
          <button class="action-btn action-neutral" data-action="inform-parents" data-request-id="${escapeHtml(request.requestId)}">Quick Alert</button>
          <button class="action-btn action-neutral" data-action="message-father" data-request-id="${escapeHtml(request.requestId)}">Msg Emergency No. 1</button>
          <button class="action-btn action-neutral" data-action="message-mother" data-request-id="${escapeHtml(request.requestId)}">Msg Emergency No. 2</button>
          <button class="action-btn action-neutral" data-action="message-stable" data-request-id="${escapeHtml(request.requestId)}">Stable Update</button>
          <button class="action-btn action-neutral" data-action="message-pickup" data-request-id="${escapeHtml(request.requestId)}">Request Pickup</button>
          <button class="action-btn action-neutral" data-action="call-parents" data-request-id="${escapeHtml(request.requestId)}">Call Emergency Contact</button>
        </div>
      </article>
    `;
  }).join("");
}

function renderStudents() {
  if (!appState.adminLoggedIn) {
    dom.studentsList.innerHTML = "Login to load the student database.";
    dom.studentsResultsMeta.textContent = "Login to search, filter, and page through the student database.";
    dom.studentsPageInfo.textContent = "Page 1 of 1";
    dom.studentsPrevBtn.disabled = true;
    dom.studentsNextBtn.disabled = true;
    return;
  }

  const studentsSearch = appState.views.studentsSearch.toLowerCase();
  const filteredStudents = appState.students.filter((student) => {
    const matchesClass = appState.views.studentsClass === "all" || cleanText(student.class) === appState.views.studentsClass;
    const matchesBlood = appState.views.studentsBlood === "all" || cleanText(student.bloodGroup).toUpperCase() === appState.views.studentsBlood;
    if (!matchesClass || !matchesBlood) {
      return false;
    }

    if (!studentsSearch) {
      return true;
    }

    const haystack = [
      student.studentId,
      student.name,
      student.class,
      student.bloodGroup,
      student.condition,
      student.personalPhone,
      student.fatherPhone,
      student.motherPhone,
      student.fatherName,
      student.motherName,
      student.address
    ].join(" ").toLowerCase();

    return haystack.includes(studentsSearch);
  });
  const paginated = paginateItems(filteredStudents, appState.views.studentsPage, appState.views.studentsPageSize);
  appState.views.studentsPage = paginated.currentPage;
  dom.studentsPageInfo.textContent = `Page ${paginated.currentPage} of ${paginated.totalPages}`;
  dom.studentsPrevBtn.disabled = paginated.currentPage <= 1;
  dom.studentsNextBtn.disabled = paginated.currentPage >= paginated.totalPages;

  if (!filteredStudents.length) {
    dom.studentsList.innerHTML = studentsSearch || appState.views.studentsClass !== "all" || appState.views.studentsBlood !== "all"
      ? "No students matched the current search or filters."
      : "No approved student records yet.";
    dom.studentsResultsMeta.textContent = studentsSearch || appState.views.studentsClass !== "all" || appState.views.studentsBlood !== "all"
      ? "No students matched the current search or filters."
      : "No approved student records yet.";
    return;
  }

  dom.studentsResultsMeta.textContent = `Showing ${paginated.startIndex + 1}-${paginated.endIndex} of ${paginated.totalItems} students.`;

  dom.studentsList.innerHTML = paginated.items.map((student) => {
    const priorityMarkup = isPriorityStudent(student.studentId)
      ? `<span class="pill pill-accent">Priority patient</span>`
      : "";
    const priorityAction = isOwnerLoggedIn()
      ? `<button class="action-btn action-support" data-action="${isPriorityStudent(student.studentId) ? "clear-priority" : "set-priority"}" data-student-id="${escapeHtml(student.studentId)}">${isPriorityStudent(student.studentId) ? "Clear Priority Patient" : "Mark Priority Patient"}</button>`
      : "";

    return `
      <article class="data-card">
        <div class="panel-header">
          <div>
            <h4>${escapeHtml(student.name)}</h4>
            <p>${escapeHtml(student.studentId)} | Approved ${formatDate(student.approvedAt)}</p>
          </div>
          <span class="status-badge status-approved">approved</span>
        </div>
        <div class="data-row">
          <span class="pill">Class ${escapeHtml(student.class)}</span>
          <span class="pill">${escapeHtml(student.bloodGroup)}</span>
          ${priorityMarkup}
          <span class="pill pill-accent">${escapeHtml(student.sourceRequestId || "Direct")}</span>
        </div>
        <p><strong>Condition:</strong> ${escapeHtml(student.condition)}</p>
        <p><strong>Personal Phone:</strong> ${escapeHtml(student.personalPhone || "Not provided")}</p>
        <p><strong>Address:</strong> ${escapeHtml(student.address || "Not provided")}</p>
        <p><strong>Father Name:</strong> ${escapeHtml(student.fatherName || "Not provided")}</p>
        <p><strong>Emergency No. 1:</strong> ${escapeHtml(student.fatherPhone || "Not provided")}</p>
        <p><strong>Mother Name:</strong> ${escapeHtml(student.motherName || "Not provided")}</p>
        <p><strong>Emergency No. 2:</strong> ${escapeHtml(student.motherPhone || "Not provided")}</p>
        <div class="card-actions">
          <button class="action-btn action-neutral" data-action="inform-parents" data-student-id="${escapeHtml(student.studentId)}">Quick Alert</button>
          <button class="action-btn action-neutral" data-action="message-father" data-student-id="${escapeHtml(student.studentId)}">Msg Emergency No. 1</button>
          <button class="action-btn action-neutral" data-action="message-mother" data-student-id="${escapeHtml(student.studentId)}">Msg Emergency No. 2</button>
          <button class="action-btn action-neutral" data-action="message-stable" data-student-id="${escapeHtml(student.studentId)}">Stable Update</button>
          <button class="action-btn action-neutral" data-action="message-pickup" data-student-id="${escapeHtml(student.studentId)}">Request Pickup</button>
          <button class="action-btn action-neutral" data-action="call-parents" data-student-id="${escapeHtml(student.studentId)}">Call Emergency Contact</button>
          <button class="action-btn action-neutral" data-action="generate-qr" data-student-id="${escapeHtml(student.studentId)}">Generate QR</button>
          <button class="action-btn action-support" data-action="activate-emergency" data-student-id="${escapeHtml(student.studentId)}">Activate Emergency Card</button>
          ${priorityAction}
          <button class="action-btn action-neutral" data-action="print-card" data-student-id="${escapeHtml(student.studentId)}">Print Card</button>
        </div>
      </article>
    `;
  }).join("");
}

function updateSummary() {
  const pendingCount = appState.requests.filter((item) => item.status === "pending").length;
  dom.pendingCount.textContent = String(pendingCount);
  dom.approvedCount.textContent = String(appState.students.length);
  dom.firebaseMode.textContent = appState.firebaseReady ? "Firebase" : "Local";
  const priorityStudent = getPriorityStudent();
  dom.prioritySummaryName.textContent = priorityStudent ? priorityStudent.name : "None";
  renderPriorityPatient();
  renderOwnerTools();
}

function updateStorageModeUI() {
  dom.firebaseMode.textContent = appState.firebaseReady ? "Firebase" : "Local";
  if (!dom.requestStatus) {
    return;
  }

  dom.requestStatus.textContent = appState.firebaseReady
    ? `Realtime Database connected. Requests sync to Firebase at ${appState.firebaseDatabaseURL}.`
    : "Firebase Realtime Database is not connected right now. Requests are saving locally only.";
}

function handleRequestFiltersChange() {
  appState.views.requestsSearch = cleanText(dom.requestsSearchInput.value);
  appState.views.requestsStatus = cleanText(dom.requestsStatusFilter.value).toLowerCase() || "all";
  appState.views.requestsPage = 1;
  renderRequests();
}

function handleStudentFiltersChange() {
  appState.views.studentsSearch = cleanText(dom.studentsSearchInput.value);
  appState.views.studentsClass = cleanText(dom.studentsClassFilter.value) || "all";
  appState.views.studentsBlood = cleanText(dom.studentsBloodFilter.value).toUpperCase() || "all";
  appState.views.studentsPageSize = Number(dom.studentsPageSize.value || 12);
  appState.views.studentsPage = 1;
  renderStudents();
}

function clearStudentFilters() {
  appState.views.studentsSearch = "";
  appState.views.studentsClass = "all";
  appState.views.studentsBlood = "all";
  appState.views.studentsPage = 1;
  appState.views.studentsPageSize = 12;
  dom.studentsSearchInput.value = "";
  dom.studentsClassFilter.value = "all";
  dom.studentsBloodFilter.value = "all";
  dom.studentsPageSize.value = "12";
  renderStudents();
}

function changeRequestsPage(direction) {
  const nextPage = appState.views.requestsPage + direction;
  if (nextPage < 1) {
    return;
  }

  appState.views.requestsPage = nextPage;
  renderRequests();
}

function changeStudentsPage(direction) {
  const nextPage = appState.views.studentsPage + direction;
  if (nextPage < 1) {
    return;
  }

  appState.views.studentsPage = nextPage;
  renderStudents();
}

function paginateItems(items, page, pageSize) {
  const safePageSize = Math.max(1, Number(pageSize || 1));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.min(Math.max(1, Number(page || 1)), totalPages);
  const startIndex = (currentPage - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, totalItems);

  return {
    items: items.slice(startIndex, endIndex),
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex
  };
}

function rebuildStudentIndex() {
  const byId = Object.create(null);
  const byPhone = Object.create(null);
  const byName = Object.create(null);

  appState.students.forEach((student) => {
    if (student.studentId) {
      byId[cleanText(student.studentId).toUpperCase()] = student;
    }

    [student.personalPhone, student.fatherPhone, student.motherPhone].forEach((phone) => {
      const normalized = normalizePhone(phone);
      if (normalized) {
        byPhone[normalized] = student;
      }
    });

    const normalizedName = cleanText(student.name).toLowerCase();
    if (!normalizedName) {
      return;
    }

    if (!(normalizedName in byName)) {
      byName[normalizedName] = student;
      return;
    }

    byName[normalizedName] = null;
  });

  appState.studentIndex = { byId, byPhone, byName };
}

function createStudentProfileMarkup(student, showQrAction = false, showRecordActions = true) {
  const priorityAction = isOwnerLoggedIn()
    ? `<button class="action-btn action-support" data-action="${isPriorityStudent(student.studentId) ? "clear-priority" : "set-priority"}" data-student-id="${escapeHtml(student.studentId)}">${isPriorityStudent(student.studentId) ? "Clear Priority Patient" : "Mark Priority Patient"}</button>`
    : "";
  const priorityLine = isPriorityStudent(student.studentId)
    ? `<p class="priority-line">Priority patient is active for rapid school response.</p>`
    : "";

  return `
    <article class="profile-card">
      <div class="panel-header">
        <div>
          <h3>${escapeHtml(student.name)}</h3>
          <p>${escapeHtml(student.studentId)} | Class ${escapeHtml(student.class)}</p>
        </div>
        <span class="pill">${escapeHtml(student.bloodGroup)}</span>
      </div>
      <p><strong>Condition:</strong> ${escapeHtml(student.condition)}</p>
      <p><strong>Personal Phone:</strong> ${escapeHtml(student.personalPhone || "Not provided")}</p>
      <p><strong>Address:</strong> ${escapeHtml(student.address || "Not provided")}</p>
      <p><strong>Father Name:</strong> ${escapeHtml(student.fatherName || "Not provided")}</p>
      <p><strong>Emergency No. 1:</strong> ${escapeHtml(student.fatherPhone || "Not provided")}</p>
      <p><strong>Mother Name:</strong> ${escapeHtml(student.motherName || "Not provided")}</p>
      <p><strong>Emergency No. 2:</strong> ${escapeHtml(student.motherPhone || "Not provided")}</p>
      <p><strong>Approved:</strong> ${formatDate(student.approvedAt)}</p>
      ${priorityLine}
      ${showRecordActions ? `
        <div class="card-actions record-actions">
          ${showQrAction ? `<button class="action-btn action-neutral" data-action="generate-qr" data-student-id="${escapeHtml(student.studentId)}">Generate QR</button>` : ""}
          <button class="action-btn action-support" data-action="activate-emergency" data-student-id="${escapeHtml(student.studentId)}">Activate Emergency</button>
          ${priorityAction}
          <button class="action-btn action-neutral" data-action="message-father" data-student-id="${escapeHtml(student.studentId)}">Msg Emergency No. 1</button>
          <button class="action-btn action-neutral" data-action="message-mother" data-student-id="${escapeHtml(student.studentId)}">Msg Emergency No. 2</button>
          <button class="action-btn action-neutral" data-action="message-stable" data-student-id="${escapeHtml(student.studentId)}">Send Stable Update</button>
          <button class="action-btn action-neutral" data-action="message-pickup" data-student-id="${escapeHtml(student.studentId)}">Request Pickup</button>
          <button class="action-btn action-support" data-action="call-support" data-student-id="${escapeHtml(student.studentId)}">Call Support</button>
          ${student.personalPhone ? `<button class="action-btn action-neutral" data-action="call-student" data-student-id="${escapeHtml(student.studentId)}">Call Student</button>` : ""}
          <button class="action-btn action-neutral" data-action="call-father" data-student-id="${escapeHtml(student.studentId)}">Call Emergency No. 1</button>
          <button class="action-btn action-neutral" data-action="call-mother" data-student-id="${escapeHtml(student.studentId)}">Call Emergency No. 2</button>
          <button class="action-btn action-neutral" data-action="copy-contacts" data-student-id="${escapeHtml(student.studentId)}">Copy Contacts</button>
          <button class="action-btn action-neutral" data-action="print-card" data-student-id="${escapeHtml(student.studentId)}">Print Card</button>
        </div>
      ` : ""}
    </article>
  `;
}

async function generateStudentQr() {
  const studentId = cleanText(dom.qrStudentId.value).toUpperCase();

  if (!studentId) {
    dom.qrCodeText.textContent = "Enter a student ID to generate a QR code.";
    showToast("Enter a student ID first.");
    return;
  }

  const qrReady = await ensureLibrary("qr");
  if (!qrReady || typeof window.QRCode !== "function") {
    dom.qrCodeText.textContent = "QR generator failed to load. Check your internet connection and refresh the page.";
    showToast("QR generator library could not be loaded.");
    return;
  }

  dom.qrCodeBox.innerHTML = "";
  const matchingStudent = appState.students.find((student) => student.studentId === studentId)
    || await storageService.getStudentById(studentId);
  const qrPayload = buildQrPayload(studentId, matchingStudent);

  try {
    new QRCode(dom.qrCodeBox, {
      text: qrPayload,
      width: 190,
      height: 190,
      colorDark: "#111111",
      colorLight: "#ffffff",
      correctLevel: window.QRCode.CorrectLevel ? window.QRCode.CorrectLevel.H : undefined
    });
  } catch (error) {
    console.error("QR generation failed:", error);
    dom.qrCodeText.textContent = "QR generation failed. Refresh the page and try again.";
    showToast("QR generation failed.");
    return;
  }

  dom.qrCodeText.textContent = matchingStudent
    ? `QR ready for ${matchingStudent.name} (${studentId}) with backup emergency lookup data.`
    : `QR ready for ${studentId}. Approve the record first if you want scan lookup to resolve automatically.`;

  showToast(`QR generated for ${studentId}.`);
}

async function startQrScanner() {
  if (appState.scannerActive) {
    showToast("QR scanner is already running.");
    return;
  }

  const scannerReady = await ensureLibrary("scanner");
  if (!scannerReady || typeof window.Html5Qrcode === "undefined") {
    dom.scanResult.innerHTML = "QR scanner library failed to load. Refresh the page and check your internet connection.";
    showToast("QR scanner library is unavailable.");
    return;
  }

  try {
    appState.lastScanValue = "";
    appState.scanner = new Html5Qrcode("qrReader");
    const scannerConfigs = await buildScannerCameraConfigs();
    let lastError = null;

    for (const scannerConfig of scannerConfigs) {
      try {
        await appState.scanner.start(scannerConfig, { fps: 10, qrbox: { width: 220, height: 220 } }, handleScanSuccess, () => {});
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
      }
    }

    if (lastError) {
      throw lastError;
    }

    appState.scannerActive = true;
    dom.scanResult.innerHTML = "Scanner active. Point the camera at a Life Scan X QR code.";
    showToast("QR scanner started.");
  } catch (error) {
    console.error("Scanner start failed:", error);
    dom.scanResult.innerHTML = "Camera access failed. Try running the site from localhost and allow camera permission.";
    showToast("Camera access failed.");
  }
}

async function stopQrScanner() {
  if (!appState.scanner || !appState.scannerActive) {
    return;
  }

  try {
    await appState.scanner.stop();
    await appState.scanner.clear();
  } catch (error) {
    console.error("Scanner stop failed:", error);
  } finally {
    appState.scannerActive = false;
    appState.scanner = null;
    showToast("QR scanner stopped.");
  }
}

async function handleScanSuccess(decodedText) {
  if (decodedText === appState.lastScanValue) {
    return;
  }

  appState.lastScanValue = decodedText;
  const scanPayload = parseScanPayload(decodedText);
  const lookupCandidates = buildScanLookupCandidates(scanPayload);
  let student = null;

  for (const candidate of lookupCandidates) {
    student = await findStudentByQuery(candidate);
    if (student) {
      break;
    }
  }

  if (student) {
    setActiveStudent(student, "qr scan");
    dom.scanResult.innerHTML = `
      ${createStudentProfileMarkup(student, true, true)}
      <p class="form-status"><strong>Scan source:</strong> ${escapeHtml(describeScanPayload(scanPayload))}</p>
    `;
    showToast(`Medical record found for ${student.name}.`);
  } else {
    dom.scanResult.innerHTML = `
      <article class="profile-card">
        <p><strong>Scanned value:</strong> ${escapeHtml(scanPayload.raw || decodedText)}</p>
        <p>No approved student record matched this QR code.</p>
        <p>Try Manual Emergency Lookup with the student ID, phone number, or student name from the scanned code.</p>
      </article>
    `;
    showToast("No approved student matched that QR code.");
  }

  await stopQrScanner();
}

function extractStudentId(rawValue) {
  if (!rawValue) {
    return "";
  }

  const trimmed = cleanText(rawValue).toUpperCase();
  const matched = trimmed.match(/SKX-\d+/);
  return matched ? matched[0] : trimmed;
}

function buildQrPayload(studentId, student) {
  if (!student) {
    return studentId;
  }

  return JSON.stringify({
    type: "life-scan-x-student",
    version: 2,
    studentId: student.studentId,
    name: student.name,
    personalPhone: student.personalPhone || "",
    fatherPhone: student.fatherPhone || "",
    motherPhone: student.motherPhone || ""
  });
}

function parseScanPayload(rawValue) {
  const trimmed = cleanText(rawValue);
  const payload = {
    raw: trimmed,
    studentId: "",
    name: "",
    personalPhone: "",
    fatherPhone: "",
    motherPhone: ""
  };

  if (!trimmed) {
    return payload;
  }

  const parsedJson = tryParseJson(trimmed);
  if (parsedJson && typeof parsedJson === "object") {
    payload.studentId = cleanText(parsedJson.studentId || parsedJson.id || parsedJson.student_id).toUpperCase();
    payload.name = cleanText(parsedJson.name || parsedJson.studentName);
    payload.personalPhone = cleanText(parsedJson.personalPhone || parsedJson.phone || parsedJson.personal_phone);
    payload.fatherPhone = cleanText(parsedJson.fatherPhone || parsedJson.father_phone);
    payload.motherPhone = cleanText(parsedJson.motherPhone || parsedJson.mother_phone);
    if (!payload.studentId) {
      payload.studentId = extractStudentId(trimmed);
    }
    return payload;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      payload.studentId = cleanText(url.searchParams.get("studentId") || url.searchParams.get("id")).toUpperCase();
      payload.name = cleanText(url.searchParams.get("name"));
      payload.personalPhone = cleanText(url.searchParams.get("personalPhone") || url.searchParams.get("phone"));
      payload.fatherPhone = cleanText(url.searchParams.get("fatherPhone"));
      payload.motherPhone = cleanText(url.searchParams.get("motherPhone"));
      if (!payload.studentId) {
        payload.studentId = extractStudentId(trimmed);
      }
      return payload;
    } catch (error) {
      console.warn("URL-based scan payload parsing skipped:", error);
    }
  }

  payload.studentId = extractStudentId(trimmed);
  if (normalizePhone(trimmed).length >= 8) {
    payload.personalPhone = trimmed;
  }
  payload.name = trimmed;
  return payload;
}

function buildScanLookupCandidates(scanPayload) {
  const candidates = [
    scanPayload.studentId,
    scanPayload.personalPhone,
    scanPayload.fatherPhone,
    scanPayload.motherPhone,
    scanPayload.name,
    scanPayload.raw
  ];

  return Array.from(new Set(candidates.map((value) => cleanText(value)).filter(Boolean)));
}

function describeScanPayload(scanPayload) {
  if (scanPayload.studentId) {
    return `student ID ${scanPayload.studentId}`;
  }

  if (scanPayload.personalPhone || scanPayload.fatherPhone || scanPayload.motherPhone) {
    return "contact-based emergency QR";
  }

  if (scanPayload.name) {
    return `student name ${scanPayload.name}`;
  }

  return "raw emergency QR payload";
}

function prefillQr(studentId) {
  if (!studentId) {
    showToast("No student ID available for QR generation.");
    return;
  }

  dom.qrStudentId.value = studentId;
  generateStudentQr();
  document.getElementById("qr-system").scrollIntoView({ behavior: "smooth", block: "start" });
}

function callEmergencyServices() {
  window.location.href = "tel:112";
}

function copySupportNumber() {
  copyText("8007545811", "Support number copied.");
}

function createDefaultChecklistState() {
  return {
    sceneSafety: false,
    breathing: false,
    recordAccess: false,
    medication: false,
    parentAlert: false,
    handover: false
  };
}

function handleChecklistInputChange() {
  appState.incident.checklist = readChecklistFromDom();
  appState.incident.notes = cleanText(dom.incidentNotes.value);
  appState.incident.updatedAt = new Date().toISOString();
  appState.incident.savedAt = "";
  appState.incident.lastLogId = "";
  renderChecklistState();
}

function readChecklistFromDom() {
  const nextState = createDefaultChecklistState();

  dom.responseChecks.forEach((checkbox) => {
    const key = cleanText(checkbox.dataset.check);
    if (!key) {
      return;
    }

    nextState[key] = checkbox.checked;
  });

  return nextState;
}

function renderChecklistState() {
  if (!dom.responseChecks || !dom.responseChecks.length) {
    return;
  }

  dom.responseChecks.forEach((checkbox) => {
    const key = cleanText(checkbox.dataset.check);
    checkbox.checked = !!appState.incident.checklist[key];
  });

  if (dom.incidentNotes) {
    dom.incidentNotes.value = appState.incident.notes || "";
  }

  if (!dom.incidentSaveStatus) {
    return;
  }

  if (!appState.activeStudent) {
    dom.incidentSaveStatus.textContent = "Checklist progress can be saved to the database for the active student.";
    return;
  }

  dom.incidentSaveStatus.textContent = appState.incident.savedAt
    ? `Incident log ${appState.incident.lastLogId} saved for ${appState.activeStudent.name} at ${formatDate(appState.incident.savedAt)}.`
    : `Checklist is ready for ${appState.activeStudent.name}. Save the current incident log when notes are complete.`;
}

function resetChecklist() {
  appState.incident.checklist = createDefaultChecklistState();
  appState.incident.notes = "";
  appState.incident.savedAt = "";
  appState.incident.lastLogId = "";
  appState.incident.updatedAt = new Date().toISOString();
  renderChecklistState();
  showToast("Responder checklist reset.");
}

async function saveIncidentLog() {
  if (!appState.activeStudent) {
    showToast("Open a student record before saving an incident log.");
    return;
  }

  appState.incident.checklist = readChecklistFromDom();
  appState.incident.notes = cleanText(dom.incidentNotes.value);

  const now = new Date().toISOString();
  const incidentId = createIncidentId();
  const report = {
    incidentId,
    studentId: appState.activeStudent.studentId,
    studentName: appState.activeStudent.name,
    status: appState.incident.status || "observation",
    source: appState.incident.source || "emergency mode",
    startedAt: appState.incident.startedAt || now,
    updatedAt: now,
    savedAt: now,
    checklist: {
      ...appState.incident.checklist
    },
    notes: appState.incident.notes || "",
    studentSnapshot: {
      studentId: appState.activeStudent.studentId,
      name: appState.activeStudent.name,
      class: appState.activeStudent.class,
      bloodGroup: appState.activeStudent.bloodGroup,
      condition: appState.activeStudent.condition,
      fatherPhone: appState.activeStudent.fatherPhone,
      motherPhone: appState.activeStudent.motherPhone
    }
  };

  try {
    await storageService.saveIncident(report);
    appState.incident.savedAt = now;
    appState.incident.lastLogId = incidentId;
    appState.incident.updatedAt = now;
    renderChecklistState();
    renderIncidentConsole();
    showToast(`Incident log saved for ${appState.activeStudent.name}.`);
  } catch (error) {
    console.error("Incident log save failed:", error);
    if (dom.incidentSaveStatus) {
      dom.incidentSaveStatus.textContent = "Incident log could not be saved right now.";
    }
    showToast("Incident log save failed.");
  }
}

function setActiveStudent(student, sourceLabel) {
  if (!student) {
    return;
  }

  const now = new Date().toISOString();
  const isSameStudent = appState.activeStudent && appState.activeStudent.studentId === student.studentId;
  appState.activeStudent = student;
  appState.incident = isSameStudent
    ? {
        ...appState.incident,
        source: sourceLabel || appState.incident.source,
        updatedAt: now,
        status: appState.incident.status || "observation",
        startedAt: appState.incident.startedAt || now
      }
    : {
        status: "observation",
        startedAt: now,
        updatedAt: now,
        source: sourceLabel || "record access",
        checklist: createDefaultChecklistState(),
        notes: "",
        savedAt: "",
        lastLogId: ""
      };
  renderEmergencyRecord();
  renderIncidentConsole();
  renderChecklistState();
}

function renderEmergencyRecord() {
  if (!dom.emergencyRecordOutput) {
    return;
  }

  if (!appState.activeStudent) {
    dom.emergencyRecordOutput.innerHTML = "Scan a QR, search a student, or open a profile to pin the active incident record here.";
    return;
  }

  dom.emergencyRecordOutput.innerHTML = createStudentProfileMarkup(appState.activeStudent, true, true);
}

function handleIncidentConsoleAction(event) {
  const button = event.target.closest("button[data-incident-status]");
  if (!button) {
    return;
  }

  if (!appState.activeStudent) {
    showToast("Open a student record first.");
    return;
  }

  const nextStatus = cleanText(button.dataset.incidentStatus).toLowerCase();
  if (!nextStatus) {
    return;
  }

  appState.incident = {
    ...appState.incident,
    status: nextStatus,
    startedAt: appState.incident.startedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  renderIncidentConsole();

  if (nextStatus === "critical") {
    showToast("Incident marked critical. Call 112 if needed.");
  } else if (nextStatus === "pickup") {
    showToast("Incident marked for parent pickup.");
  } else {
    showToast(`Incident status updated to ${nextStatus}.`);
  }
}

function renderIncidentConsole() {
  if (!dom.incidentStatusBadge || !dom.incidentMeta) {
    return;
  }

  const currentStatus = appState.incident.status || "standby";
  dom.incidentStatusBadge.className = `pill incident-status-badge incident-status-${currentStatus}`;
  dom.incidentStatusBadge.textContent = formatIncidentLabel(currentStatus);

  if (!appState.activeStudent) {
    dom.incidentMeta.textContent = "No active student selected yet. Scan, search, or open a record to begin.";
    return;
  }

  const sourceLabel = appState.incident.source ? `Opened from ${appState.incident.source}` : "Incident active";
  const startedAt = appState.incident.startedAt ? formatDate(appState.incident.startedAt) : "just now";
  const updatedAt = appState.incident.updatedAt ? formatDate(appState.incident.updatedAt) : startedAt;

  dom.incidentMeta.textContent = `${appState.activeStudent.name} is active in emergency mode. ${sourceLabel}. Started ${startedAt}. Last update ${updatedAt}.`;
}

function informParents(record) {
  if (!record) {
    showToast("Emergency contact is not available.");
    return;
  }

  const primaryContact = getPrimaryParentContact(record);
  if (!primaryContact) {
    showToast("No emergency contact number found.");
    return;
  }

  const message = buildParentMessage(record, primaryContact.role, "alert");
  openSmsComposer(primaryContact.phone, message);
  if (appState.activeStudent && record.studentId && appState.activeStudent.studentId === record.studentId) {
    appState.incident = {
      ...appState.incident,
      status: appState.incident.status === "standby" ? "observation" : appState.incident.status,
      updatedAt: new Date().toISOString()
    };
    renderIncidentConsole();
  }
  showToast(`Opening message flow for ${primaryContact.phone}.`);
}

function sendStableUpdate(record) {
  if (!record) {
    showToast("Emergency contact is not available.");
    return;
  }

  const primaryContact = getPrimaryParentContact(record);
  if (!primaryContact) {
    showToast("No emergency contact number found.");
    return;
  }

  const message = buildParentMessage(record, primaryContact.role, "stable");
  openSmsComposer(primaryContact.phone, message);
  if (appState.activeStudent && record.studentId && appState.activeStudent.studentId === record.studentId) {
    appState.incident = {
      ...appState.incident,
      status: "stable",
      updatedAt: new Date().toISOString()
    };
    renderIncidentConsole();
  }
  showToast("Opening stable-update message.");
}

function requestImmediatePickup(record) {
  if (!record) {
    showToast("Emergency contact is not available.");
    return;
  }

  const primaryContact = getPrimaryParentContact(record);
  if (!primaryContact) {
    showToast("No emergency contact number found.");
    return;
  }

  const message = buildParentMessage(record, primaryContact.role, "pickup");
  openSmsComposer(primaryContact.phone, message);
  if (appState.activeStudent && record.studentId && appState.activeStudent.studentId === record.studentId) {
    appState.incident = {
      ...appState.incident,
      status: "pickup",
      updatedAt: new Date().toISOString()
    };
    renderIncidentConsole();
  }
  showToast("Opening urgent pickup message.");
}

function messageParent(record, relationship, templateKey) {
  if (!record) {
    showToast("Emergency contact is not available.");
    return;
  }

  const parentContact = getParentContact(record, relationship);
  if (!parentContact) {
    showToast(`Emergency No. ${relationship === "father" ? "1" : "2"} is not available.`);
    return;
  }

  openSmsComposer(parentContact.phone, buildParentMessage(record, relationship, templateKey));
  if (appState.activeStudent && record.studentId && appState.activeStudent.studentId === record.studentId) {
    appState.incident = {
      ...appState.incident,
      status: templateKey === "pickup" ? "pickup" : (templateKey === "stable" ? "stable" : (appState.incident.status || "observation")),
      updatedAt: new Date().toISOString()
    };
    renderIncidentConsole();
  }
  showToast(`Opening message flow for ${parentContact.phone}.`);
}

function callParents(record) {
  if (!record) {
    showToast("Emergency contact is not available.");
    return;
  }

  const primaryContact = getPrimaryParentContact(record);
  const phone = primaryContact ? primaryContact.phone : "";

  if (!phone) {
    showToast("No emergency contact number found.");
    return;
  }

  callNumber(phone);
}

function callNumber(phone) {
  if (!phone) {
    showToast("Phone number not available.");
    return;
  }

  window.location.href = `tel:${phone}`;
  showToast(`Calling ${phone}.`);
}

async function copyContacts(student) {
  if (!student) {
    showToast("No contact details available.");
    return;
  }

  const contactBlock = [
    `Student: ${student.name}`,
    `Student ID: ${student.studentId}`,
    `Blood Group: ${student.bloodGroup}`,
    `Condition: ${student.condition}`,
    `Personal Phone: ${student.personalPhone || "Not provided"}`,
    `Address: ${student.address || "Not provided"}`,
    `Father Name: ${student.fatherName || "Not provided"}`,
    `Emergency No. 1: ${student.fatherPhone || "Not provided"}`,
    `Mother Name: ${student.motherName || "Not provided"}`,
    `Emergency No. 2: ${student.motherPhone || "Not provided"}`,
    `Support: 8007545811`
  ].join("\n");

  await copyText(contactBlock, "Emergency contacts copied.");
}

async function copyText(text, successMessage) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(successMessage || "Copied.");
      return;
    }
  } catch (error) {
    console.warn("Clipboard API unavailable:", error);
  }

  const tempInput = document.createElement("textarea");
  tempInput.value = text;
  tempInput.setAttribute("readonly", "readonly");
  tempInput.style.position = "absolute";
  tempInput.style.left = "-9999px";
  document.body.appendChild(tempInput);
  tempInput.select();
  document.execCommand("copy");
  tempInput.remove();
  showToast(successMessage || "Copied.");
}

function printStudentCard(student) {
  if (!student) {
    showToast("No student record available to print.");
    return;
  }

  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) {
    showToast("Allow pop-ups to print the emergency card.");
    return;
  }

  printWindow.document.write(`
    <html>
      <head>
        <title>Life Scan X Emergency Card</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
          .card { border: 2px solid #111; border-radius: 16px; padding: 24px; }
          h1 { margin: 0 0 12px; }
          p { margin: 8px 0; line-height: 1.5; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>Life Scan X Emergency Card</h1>
          <p><strong>Student:</strong> ${escapeHtml(student.name)}</p>
          <p><strong>Student ID:</strong> ${escapeHtml(student.studentId)}</p>
          <p><strong>Class:</strong> ${escapeHtml(student.class)}</p>
          <p><strong>Blood Group:</strong> ${escapeHtml(student.bloodGroup)}</p>
          <p><strong>Condition:</strong> ${escapeHtml(student.condition)}</p>
          <p><strong>Personal Phone:</strong> ${escapeHtml(student.personalPhone || "Not provided")}</p>
          <p><strong>Address:</strong> ${escapeHtml(student.address || "Not provided")}</p>
          <p><strong>Father Name:</strong> ${escapeHtml(student.fatherName || "Not provided")}</p>
          <p><strong>Emergency No. 1:</strong> ${escapeHtml(student.fatherPhone || "Not provided")}</p>
          <p><strong>Mother Name:</strong> ${escapeHtml(student.motherName || "Not provided")}</p>
          <p><strong>Emergency No. 2:</strong> ${escapeHtml(student.motherPhone || "Not provided")}</p>
          <p><strong>Support:</strong> RUDRA PARDESHI - 8007545811</p>
        </div>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

function renderStudentEditPanel(student) {
  if (!dom.studentEditPanel || !dom.studentEditForm) {
    return;
  }

  if (!student) {
    dom.studentEditPanel.classList.add("hidden");
    dom.studentEditForm.reset();
    dom.studentEditStatus.textContent = "Login to update your approved student record.";
    return;
  }

  dom.studentEditPanel.classList.remove("hidden");
  dom.studentEditId.value = student.studentId || "";
  dom.studentEditName.value = student.name || "";
  dom.studentEditClass.value = student.class || "";
  dom.studentEditBloodGroup.value = student.bloodGroup || "";
  dom.studentEditCondition.value = student.condition || "";
  dom.studentEditPersonalPhone.value = student.personalPhone || "";
  dom.studentEditAddress.value = student.address || "";
  dom.studentEditFatherName.value = student.fatherName || "";
  dom.studentEditFatherPhone.value = student.fatherPhone || "";
  dom.studentEditMotherName.value = student.motherName || "";
  dom.studentEditMotherPhone.value = student.motherPhone || "";
  dom.studentEditStatus.textContent = `Editing approved record ${student.studentId}. Save changes when details are updated.`;
}

function renderOwnerTools() {
  if (!dom.ownerTools) {
    return;
  }

  const ownerMode = isOwnerLoggedIn();
  dom.ownerTools.classList.toggle("hidden", !ownerMode);
  const priorityStudent = getPriorityStudent();
  const hasPriorityId = !!appState.meta.priorityStudentId;

  if (dom.openPriorityBtn) {
    dom.openPriorityBtn.disabled = !priorityStudent;
  }

  if (dom.clearPriorityBtn) {
    dom.clearPriorityBtn.disabled = !hasPriorityId;
  }

  if (dom.ownerToolsStatus) {
    dom.ownerToolsStatus.textContent = ownerMode
      ? priorityStudent
        ? `Owner tools ready. Priority patient is ${priorityStudent.name}.`
        : appState.meta.priorityStudentId
          ? `Owner tools ready. Priority patient ID ${appState.meta.priorityStudentId} is saved and waiting for record sync.`
          : "Owner tools ready. Mark a student as priority to keep them one tap away."
      : "Owner-only tools unlock after owner login.";
  }

  if (dom.sheetImportStatus) {
    dom.sheetImportStatus.textContent = ownerMode
      ? "Owner can import Google Sheet rows directly into approved students without request approval."
      : "Owner login is required for direct Google Sheet import.";
  }
}

function renderPriorityPatient() {
  const priorityStudent = getPriorityStudent();
  const priorityId = appState.meta.priorityStudentId;

  if (dom.prioritySummaryName) {
    dom.prioritySummaryName.textContent = priorityStudent ? priorityStudent.name : (priorityId || "None");
  }

  if (dom.priorityPatientName) {
    dom.priorityPatientName.textContent = priorityStudent ? priorityStudent.name : (priorityId || "No priority patient set");
  }

  if (dom.priorityPatientDetails) {
    dom.priorityPatientDetails.textContent = priorityStudent
      ? `${priorityStudent.condition} | ${priorityStudent.bloodGroup} | ${priorityStudent.studentId}`
      : priorityId
        ? `Priority patient ID ${priorityId} is saved and will appear once the record finishes loading.`
        : "Owner can pin a high-risk student for instant emergency focus.";
  }
}

function hydrateSessionViews() {
  if (appState.activeStudent) {
    const activeMatch = appState.students.find((student) => student.studentId === appState.activeStudent.studentId);
    if (activeMatch) {
      appState.activeStudent = activeMatch;
    }
  }

  if (appState.studentSessionId) {
    const loggedInStudent = appState.students.find((student) => student.studentId === appState.studentSessionId);
    if (loggedInStudent) {
      dom.studentProfileOutput.innerHTML = createStudentProfileMarkup(loggedInStudent, true, true);
      renderStudentEditPanel(loggedInStudent);
    }
  }

  renderEmergencyRecord();
  renderIncidentConsole();
  renderChecklistState();
}

function syncStudentInState(student) {
  if (!student) {
    return;
  }

  const existingIndex = appState.students.findIndex((item) => item.studentId === student.studentId);
  if (existingIndex >= 0) {
    appState.students[existingIndex] = {
      ...appState.students[existingIndex],
      ...student
    };
  } else {
    appState.students.unshift(student);
  }

  rebuildStudentIndex();
  renderStudents();
  updateSummary();
}

function normalizeMeta(meta) {
  return {
    lastStudentNumber: Number(meta && meta.lastStudentNumber ? meta.lastStudentNumber : 1040),
    priorityStudentId: cleanText(meta && meta.priorityStudentId).toUpperCase(),
    priorityUpdatedAt: cleanText(meta && meta.priorityUpdatedAt)
  };
}

function getPriorityStudent() {
  if (!appState.meta.priorityStudentId) {
    return null;
  }

  return appState.students.find((student) => student.studentId === appState.meta.priorityStudentId) || null;
}

function isPriorityStudent(studentId) {
  return !!studentId && cleanText(studentId).toUpperCase() === appState.meta.priorityStudentId;
}

function isOwnerLoggedIn() {
  return appState.adminLoggedIn && appState.adminRole === "owner";
}

function formatIncidentLabel(status) {
  const labels = {
    standby: "Standby",
    observation: "Observation",
    stable: "Stable",
    pickup: "Pickup Needed",
    critical: "Critical"
  };

  return labels[status] || "Standby";
}

function buildParentSmsRecipients(record) {
  const recipients = Array.from(new Set([
    cleanText(record && record.fatherPhone),
    cleanText(record && record.motherPhone)
  ].filter(Boolean)));

  return recipients.join(",");
}

function getPrimaryParentContact(record) {
  return getParentContact(record, "father") || getParentContact(record, "mother");
}

function getParentContact(record, relationship) {
  if (!record) {
    return null;
  }

  const role = cleanText(relationship).toLowerCase();
  const name = role === "mother" ? cleanText(record.motherName) : cleanText(record.fatherName);
  const phone = role === "mother" ? cleanText(record.motherPhone) : cleanText(record.fatherPhone);

  if (!phone) {
    return null;
  }

  return {
    role,
    name,
    phone
  };
}

function buildParentMessage(record, relationship, templateKey) {
  const contact = getParentContact(record, relationship) || getPrimaryParentContact(record);
  const parentLabel = contact && contact.name
    ? contact.name
    : relationship === "father"
      ? "Emergency Contact 1"
      : "Emergency Contact 2";

  if (templateKey === "stable") {
    return `Hello ${parentLabel}, Life Scan X update for ${record.name}: there was a medical emergency at school, but the student is now stable and under observation. Please stay available for further contact. Support line: 8007545811.`;
  }

  if (templateKey === "pickup") {
    return `Hello ${parentLabel}, Life Scan X urgent notice for ${record.name}: please immediately come to school to take your child home. Support line: 8007545811.`;
  }

  return `Hello ${parentLabel}, Life Scan X alert for ${record.name}: the student needs medical attention support at school. Please contact the school immediately. Support line: 8007545811.`;
}

function getHealthChangeSummary(previousRecord, nextRecord) {
  const fields = [
    { key: "bloodGroup", label: "Blood group" },
    { key: "condition", label: "Medical condition" }
  ];

  return fields.map((field) => {
    const previousValue = cleanText(previousRecord && previousRecord[field.key]);
    const nextValue = cleanText(nextRecord && nextRecord[field.key]);
    if (previousValue === nextValue) {
      return "";
    }

    return `${field.label}: ${previousValue || "Not set"} -> ${nextValue || "Not set"}`;
  }).filter(Boolean);
}

function notifyParentsOfHealthChange(student, changes) {
  if (!student || !changes || !changes.length) {
    return;
  }

  const recipients = buildParentSmsRecipients(student);
  if (!recipients) {
    showToast("Health profile changed, but no emergency contact number is available.");
    return;
  }

  const message = [
    `Life Scan X health update for ${student.name}.`,
    ...changes,
    "Please review the updated medical profile and contact the school if anything is incorrect.",
    "Support line: 8007545811."
  ].join(" ");

  openSmsComposer(recipients, message);
  showToast("Emergency contact health-update message opened.");
}

function openSmsComposer(phone, message) {
  const safePhone = cleanText(phone);
  if (!safePhone) {
    showToast("Phone number not available.");
    return;
  }

  window.location.href = `sms:${safePhone}?body=${encodeURIComponent(message)}`;
}

async function setPriorityStudent(studentId) {
  if (!isOwnerLoggedIn()) {
    showToast("Only the owner can change the priority patient.");
    return;
  }

  const normalizedStudentId = cleanText(studentId).toUpperCase();
  const student = await storageService.getStudentById(normalizedStudentId);
  if (!student) {
    showToast("Priority student record not found.");
    return;
  }

  const updates = {
    priorityStudentId: normalizedStudentId,
    priorityUpdatedAt: new Date().toISOString()
  };

  await storageService.updateMeta(updates);
  appState.meta = {
    ...appState.meta,
    ...updates
  };
  renderPriorityPatient();
  renderStudents();
  renderOwnerTools();
  hydrateSessionViews();
  showToast(`${student.name} is now the priority patient.`);
}

async function clearPriorityStudent() {
  if (!isOwnerLoggedIn()) {
    showToast("Only the owner can clear the priority patient.");
    return;
  }

  await storageService.updateMeta({
    priorityStudentId: "",
    priorityUpdatedAt: new Date().toISOString()
  });

  appState.meta = {
    ...appState.meta,
    priorityStudentId: "",
    priorityUpdatedAt: new Date().toISOString()
  };
  renderPriorityPatient();
  renderStudents();
  renderOwnerTools();
  hydrateSessionViews();
  showToast("Priority patient cleared.");
}

function openPriorityRecord() {
  const priorityStudent = getPriorityStudent();
  if (!priorityStudent) {
    showToast(appState.meta.priorityStudentId
      ? "Priority patient is saved but the record is still syncing."
      : "No priority patient is set.");
    return;
  }

  setActiveStudent(priorityStudent, "priority record");
  dom.lookupInput.value = priorityStudent.studentId;
  dom.lookupResult.innerHTML = createStudentProfileMarkup(priorityStudent, true, true);
  document.getElementById("emergency").scrollIntoView({ behavior: "smooth", block: "start" });
  showToast(`Priority record opened for ${priorityStudent.name}.`);
}

async function importStudentsFromSheet() {
  if (!isOwnerLoggedIn()) {
    showToast("Only the owner can import students directly into the database.");
    return;
  }

  const sheetUrl = cleanText(dom.sheetImportUrl.value);
  if (!sheetUrl) {
    dom.sheetImportStatus.textContent = "Paste the Google Sheet URL first.";
    showToast("Google Sheet URL is required.");
    return;
  }

  dom.sheetImportStatus.textContent = "Fetching Google Sheet data...";
  window.localStorage.setItem(SHEET_IMPORT_URL_KEY, sheetUrl);

  try {
    const csvText = await fetchGoogleSheetCsv(sheetUrl);
    const csvRows = parseCsv(csvText);
    const rowObjects = csvRowsToObjects(csvRows);
    const importedCandidates = rowObjects
      .map(mapImportedSheetRow)
      .filter((student) => student && student.name);

    if (!importedCandidates.length) {
      dom.sheetImportStatus.textContent = "No valid student rows were found in that sheet.";
      showToast("No importable student rows were found.");
      return;
    }

    if (!appState.students.length) {
      appState.students = await storageService.getStudents();
      rebuildStudentIndex();
    }

    const preparedStudents = [];
    let skippedCount = 0;

    importedCandidates.forEach((candidate) => {
      if (isDuplicateImportedStudent(candidate, preparedStudents)) {
        skippedCount += 1;
        return;
      }

      preparedStudents.push(candidate);
    });

    if (!preparedStudents.length) {
      dom.sheetImportStatus.textContent = `All ${skippedCount} rows already exist in the approved student database.`;
      showToast("No new students needed to be imported.");
      return;
    }

    const now = new Date().toISOString();
    const importedRecords = [];

    if (appState.firebaseReady) {
      const meta = normalizeMeta(await storageService.getMeta());
      let lastStudentNumber = Number(meta.lastStudentNumber || 1040);
      const updates = {};

      preparedStudents.forEach((candidate) => {
        lastStudentNumber += 1;
        const studentId = `SKX-${String(lastStudentNumber).padStart(4, "0")}`;
        const record = buildImportedStudentRecord(candidate, studentId, now);
        importedRecords.push(record);
        updates[`students/${studentId}`] = record;
      });

      updates["meta/lastStudentNumber"] = lastStudentNumber;
      await appState.db.ref().update(updates);
    } else {
      for (const candidate of preparedStudents) {
        const studentId = await storageService.nextStudentId();
        const record = buildImportedStudentRecord(candidate, studentId, now);
        importedRecords.push(record);
        await storageService.saveStudent(record);
      }
    }

    appState.students = appState.students.concat(importedRecords).sort(sortByRecent);
    rebuildStudentIndex();
    renderStudents();
    updateSummary();
    hydrateSessionViews();

    dom.sheetImportStatus.textContent = `Imported ${importedRecords.length} students directly into approved records. Skipped ${skippedCount} duplicates.`;
    showToast(`Imported ${importedRecords.length} students.`);
  } catch (error) {
    console.error("Google Sheet import failed:", error);
    dom.sheetImportStatus.textContent = "Google Sheet import failed. Check the link and make sure the sheet is viewable.";
    showToast("Google Sheet import failed.");
  }
}

function exportStudentsCsv() {
  if (!isOwnerLoggedIn()) {
    showToast("Only the owner can export the student database.");
    return;
  }

  if (!appState.students.length) {
    showToast("No approved students are available to export.");
    return;
  }

  const csv = buildStudentExportCsv(appState.students);
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `life-scan-x-students-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Excel-ready student export downloaded.");
}

async function fetchGoogleSheetCsv(sheetUrl) {
  const candidates = buildGoogleSheetCsvUrls(sheetUrl);
  let lastError = null;

  for (const candidateUrl of candidates) {
    try {
      const response = await fetch(candidateUrl, {
        method: "GET",
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error(`Sheet fetch failed with status ${response.status}`);
      }

      const text = await response.text();
      if (text && text.includes(",")) {
        return text;
      }
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("Unable to fetch Google Sheet CSV.");
}

function buildGoogleSheetCsvUrls(sheetUrl) {
  const sheetRef = parseGoogleSheetReference(sheetUrl);
  if (!sheetRef) {
    throw new Error("Invalid Google Sheet URL.");
  }

  return [
    `https://docs.google.com/spreadsheets/d/${sheetRef.sheetId}/gviz/tq?tqx=out:csv&gid=${sheetRef.gid}`,
    `https://docs.google.com/spreadsheets/d/${sheetRef.sheetId}/export?format=csv&gid=${sheetRef.gid}`
  ];
}

function parseGoogleSheetReference(sheetUrl) {
  const cleanUrl = cleanText(sheetUrl);
  const match = cleanUrl.match(/spreadsheets\/d\/([a-zA-Z0-9-_]+)/i);
  if (!match) {
    return null;
  }

  let gid = "0";
  try {
    const parsedUrl = new URL(cleanUrl);
    gid = cleanText(parsedUrl.searchParams.get("gid")) || "0";
  } catch (error) {
    gid = "0";
  }

  return {
    sheetId: match[1],
    gid
  };
}

function parseCsv(text) {
  const rows = [];
  let currentRow = [];
  let currentField = "";
  let insideQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const nextChar = text[index + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        index += 1;
      } else {
        insideQuotes = !insideQuotes;
      }
      continue;
    }

    if (char === "," && !insideQuotes) {
      currentRow.push(currentField);
      currentField = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !insideQuotes) {
      if (char === "\r" && nextChar === "\n") {
        index += 1;
      }

      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      continue;
    }

    currentField += char;
  }

  if (currentField || currentRow.length) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cleanText(cell)));
}

function csvRowsToObjects(rows) {
  if (!rows.length) {
    return [];
  }

  const headers = rows[0].map((header) => normalizeHeaderKey(header));
  return rows.slice(1).map((row) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = cleanText(row[index]);
    });
    return record;
  });
}

function normalizeHeaderKey(value) {
  return cleanText(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function pickImportedField(record, aliases) {
  for (const alias of aliases) {
    const key = normalizeHeaderKey(alias);
    if (record[key]) {
      return cleanText(record[key]);
    }
  }

  return "";
}

function mapImportedSheetRow(record) {
  const name = pickImportedField(record, ["Name", "Student Name"]);
  if (!name) {
    return null;
  }

  return {
    name,
    class: normalizeImportedClass(pickImportedField(record, ["garde", "grade", "class"])),
    bloodGroup: normalizeImportedBloodGroup(pickImportedField(record, ["blood group", "bloodgroup"])),
    condition: normalizeImportedCondition(pickImportedField(record, ["ANY TYPE OF PREVIOUS OR CURRENT MEDICAL CONDITION", "condition", "medical condition"])),
    personalPhone: pickImportedField(record, ["YOUR Phone number", "your phone number", "student phone number", "phone"]),
    address: pickImportedField(record, ["Address", "address"]),
    fatherName: pickImportedField(record, ["FATHERS NAME", "father name"]),
    fatherPhone: pickImportedField(record, ["EMERGENCY NUMBER 1", "emergency number 1", "emergency no 1"]),
    motherName: pickImportedField(record, ["MOTHERS NAME", "mother name"]),
    motherPhone: pickImportedField(record, ["EMERGENCY NUMBER 2", "emergency number 2", "emergency no 2"]),
    email: pickImportedField(record, ["Email", "Email Address", "email address"]),
    submittedAt: pickImportedField(record, ["Timestamp", "timestamp"])
  };
}

function normalizeImportedClass(value) {
  const match = cleanText(value).match(/\d+/);
  return match ? match[0] : cleanText(value);
}

function normalizeImportedBloodGroup(value) {
  const upperValue = cleanText(value).toUpperCase();
  const match = upperValue.match(/\b(AB|A|B|O)[+-]\b/);
  return match ? match[0] : upperValue;
}

function normalizeImportedCondition(value) {
  const condition = cleanText(value);
  if (!condition || /^(no|nil|none|nothing|na|n\/a|good)$/i.test(condition)) {
    return "None reported";
  }

  return condition;
}

function isDuplicateImportedStudent(candidate, stagedStudents = []) {
  const combinedStudents = appState.students.concat(stagedStudents);
  const candidateName = cleanText(candidate.name).toLowerCase();
  const candidatePersonalPhone = normalizePhone(candidate.personalPhone);
  const candidatePhones = [
    normalizePhone(candidate.personalPhone),
    normalizePhone(candidate.fatherPhone),
    normalizePhone(candidate.motherPhone)
  ].filter(Boolean);

  return combinedStudents.some((student) => {
    const studentName = cleanText(student.name).toLowerCase();
    const studentPersonalPhone = normalizePhone(student.personalPhone);
    const studentPhones = [
      normalizePhone(student.personalPhone),
      normalizePhone(student.fatherPhone),
      normalizePhone(student.motherPhone)
    ].filter(Boolean);

    return (candidatePersonalPhone && studentPersonalPhone === candidatePersonalPhone)
      || (studentName === candidateName
        && candidatePhones.some((phone) => studentPhones.includes(phone)));
  });
}

function buildImportedStudentRecord(candidate, studentId, nowIso) {
  return {
    studentId,
    name: candidate.name,
    class: candidate.class || "10",
    bloodGroup: candidate.bloodGroup || "Not set",
    condition: candidate.condition || "None reported",
    personalPhone: candidate.personalPhone || "",
    address: candidate.address || "",
    fatherName: candidate.fatherName || "",
    fatherPhone: candidate.fatherPhone || "",
    motherName: candidate.motherName || "",
    motherPhone: candidate.motherPhone || "",
    email: candidate.email || "",
    passwordHash: hashPassword(normalizePhone(candidate.personalPhone) || normalizePhone(candidate.fatherPhone) || normalizePhone(candidate.motherPhone) || studentId),
    approvedAt: nowIso,
    sourceRequestId: "Google Sheet Import",
    importedFromSheet: true,
    importedAt: nowIso,
    submittedAt: candidate.submittedAt || nowIso
  };
}

function buildStudentExportCsv(students) {
  const headers = [
    "Student ID",
    "Name",
    "Class",
    "Blood Group",
    "Condition",
    "Priority Patient",
    "Personal Phone",
    "Address",
    "Father Name",
    "Emergency No. 1",
    "Mother Name",
    "Emergency No. 2",
    "Approved At"
  ];

  const rows = students.map((student) => {
    return [
      student.studentId,
      student.name,
      student.class,
      student.bloodGroup,
      student.condition,
      isPriorityStudent(student.studentId) ? "Yes" : "No",
      student.personalPhone || "",
      student.address || "",
      student.fatherName,
      student.fatherPhone,
      student.motherName,
      student.motherPhone,
      formatDate(student.approvedAt)
    ];
  });

  return [headers, ...rows]
    .map((row) => row.map(escapeCsv).join(","))
    .join("\r\n");
}

function escapeCsv(value) {
  const stringValue = String(value || "");
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replaceAll('"', '""')}"`;
  }

  return stringValue;
}

function openChatbaseWidget() {
  if (typeof window.chatbase !== "function") {
    showToast("Live agent is still loading.");
    return;
  }

  try {
    window.chatbase("open");
    showToast("Live agent opened.");
  } catch (error) {
    console.warn("Chatbase open skipped:", error);
    showToast("Live agent could not open right now.");
  }
}

async function identifyChatbaseUser(user) {
  if (!user || !user.user_id || typeof window.chatbase !== "function" || chatbaseIdentifyInFlight) {
    return;
  }

  chatbaseIdentifyInFlight = true;

  try {
    const response = await fetch("/api/chatbase-token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ user })
    });

    if (!response.ok) {
      throw new Error(`Chatbase token request failed with status ${response.status}`);
    }

    const { token } = await response.json();
    if (!token) {
      throw new Error("Missing Chatbase token in response.");
    }

    window.chatbase("identify", {
      token,
      name: user.name || undefined,
      role: user.custom_attributes && user.custom_attributes.role ? user.custom_attributes.role : undefined
    });
  } catch (error) {
    console.warn("Chatbase identify skipped:", error);
  } finally {
    chatbaseIdentifyInFlight = false;
  }
}

function resetChatbaseUser() {
  if (typeof window.chatbase !== "function") {
    return;
  }

  try {
    window.chatbase("resetUser");
  } catch (error) {
    console.warn("Chatbase reset skipped:", error);
  }
}

function handleChatSubmit(event) {
  event.preventDefault();
  const prompt = cleanText(dom.chatInput.value);

  if (!prompt) {
    return;
  }

  sendChat(prompt);
}

function seedChatbot() {
  addChatMessage("bot", "Life Scan X emergency assistant online. Ask about asthma, burns, fainting, allergies, seizures, stable updates, or urgent parent pickup.");
  addChatMessage("bot", "For live agent help, use the Open Live Agent button. For severe emergencies, call 112 immediately.");
}

function sendChat(message) {
  addChatMessage("user", message);
  dom.chatInput.value = "";

  window.setTimeout(() => {
    addChatMessage("bot", generateEmergencyResponse(message));
  }, 300);
}

function addChatMessage(role, text) {
  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${role}`;
  bubble.textContent = text;
  dom.chatMessages.appendChild(bubble);
  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

function generateEmergencyResponse(input) {
  const message = input.toLowerCase();

  if (message.includes("asthma") || message.includes("inhaler")) {
    return "Asthma response: keep the student upright, help them use the inhaler, calm breathing, and escalate to 112 if breathing remains difficult.";
  }

  if (message.includes("faint") || message.includes("unconscious")) {
    return "Fainting response: lay the student flat, raise the legs slightly, loosen tight clothing, and monitor breathing until they recover.";
  }

  if (message.includes("burn")) {
    return "Burn response: cool the burn with running water for at least 10 minutes, remove tight items nearby, and avoid ice or thick creams.";
  }

  if (message.includes("allergy") || message.includes("anaphylaxis")) {
    return "Allergy response: remove the trigger if known, monitor breathing, use prescribed emergency medication, and call 112 if symptoms worsen.";
  }

  if (message.includes("seizure")) {
    return "Seizure response: move hard objects away, do not restrain the student, and place them on their side once convulsions stop.";
  }

  if (message.includes("parent") || message.includes("inform")) {
    return "Parent contact flow: confirm the student status, use the admin dashboard to inform or call parents, and share calm, clear medical details only.";
  }

  if (message.includes("stable")) {
    return "Stable-update flow: confirm the student is clinically stable, send the stable parent update, and keep the incident console marked Stable or Observation.";
  }

  if (message.includes("pickup") || message.includes("take your child home")) {
    return "Pickup flow: request immediate parent pickup, keep the child under observation, and prepare the student record and support contact for handover.";
  }

  if (message.includes("priority")) {
    return "Priority patient flow: only the owner can mark a student as priority. Once marked, the student stays visible in the hero panel and owner tools for faster emergency access.";
  }

  if (message.includes("112") || message.includes("emergency")) {
    return "Emergency response: call 112 immediately, scan the Life Scan X QR if available, and keep the student monitored until help arrives.";
  }

  return "I can help with asthma, fainting, burns, allergies, seizures, parent contact, stable updates, urgent pickup, priority patient flow, or escalation to 112.";
}

function initRevealObserver() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
      }
    });
  }, { threshold: 0.15 });

  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
}

function buildDnaBackground() {
  const positions = [
    { left: "2%", top: "10%" },
    { right: "3%", top: "28%" }
  ];

  positions.forEach((position, helixIndex) => {
    const helix = document.createElement("div");
    helix.className = "dna-helix";
    Object.assign(helix.style, position);

    for (let index = 0; index < 18; index += 1) {
      const rung = document.createElement("div");
      rung.className = "dna-rung";
      rung.style.top = `${index * 28}px`;
      rung.style.animationDelay = `${index * 0.12 + helixIndex * 0.35}s`;

      const leftNode = document.createElement("span");
      leftNode.className = "dna-node left";
      const rightNode = document.createElement("span");
      rightNode.className = "dna-node right";
      const link = document.createElement("span");
      link.className = "dna-link";

      rung.appendChild(leftNode);
      rung.appendChild(link);
      rung.appendChild(rightNode);
      helix.appendChild(rung);
    }

    dom.dnaBackground.appendChild(helix);
  });
}

async function ensureLibrary(kind) {
  if (kind === "qr" && typeof window.QRCode === "function") {
    return true;
  }

  if (kind === "scanner" && typeof window.Html5Qrcode !== "undefined") {
    return true;
  }

  const sources = LIBRARY_SOURCES[kind] || [];

  for (const source of sources) {
    try {
      await loadScriptOnce(source);

      if (kind === "qr" && typeof window.QRCode === "function") {
        return true;
      }

      if (kind === "scanner" && typeof window.Html5Qrcode !== "undefined") {
        return true;
      }
    } catch (error) {
      console.warn(`Failed to load ${kind} library from ${source}`, error);
    }
  }

  return false;
}

function loadScriptOnce(source) {
  if (scriptLoadCache[source]) {
    return scriptLoadCache[source];
  }

  scriptLoadCache[source] = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = source;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve(true);
    };
    script.onerror = () => reject(new Error(`Failed loading ${source}`));
    document.head.appendChild(script);
  });

  return scriptLoadCache[source];
}

async function buildScannerCameraConfigs() {
  const configs = [{ facingMode: "environment" }, { facingMode: "user" }];
  const cameras = typeof Html5Qrcode.getCameras === "function" ? await Html5Qrcode.getCameras() : [];

  cameras.forEach((camera) => {
    if (camera && camera.id) {
      configs.push({ deviceId: { exact: camera.id } });
    }
  });

  return configs;
}

function startPetalAnimation() {
  for (let index = 0; index < 16; index += 1) {
    window.setTimeout(spawnPetal, index * 320);
  }

  window.setInterval(spawnPetal, 700);
}

function spawnPetal() {
  const petal = document.createElement("span");
  const duration = 9000 + Math.random() * 6000;
  const drift = -120 + Math.random() * 240;
  const size = 10 + Math.random() * 14;

  petal.className = "petal";
  petal.style.left = `${Math.random() * 100}%`;
  petal.style.width = `${size}px`;
  petal.style.height = `${size * 0.88}px`;
  petal.style.animationDuration = `${duration}ms, ${3200 + Math.random() * 1800}ms`;
  petal.style.animationDelay = `0ms, ${Math.random() * 1000}ms`;
  petal.style.setProperty("--drift-x", `${drift}px`);
  petal.style.opacity = String(0.45 + Math.random() * 0.45);

  dom.petalLayer.appendChild(petal);
  window.setTimeout(() => petal.remove(), duration + 1200);
}

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  dom.toastContainer.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 3200);
}

function withTimeout(promise, timeoutMs) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      window.setTimeout(() => reject(new Error("Timed out while connecting to Firebase.")), timeoutMs);
    })
  ]);
}

async function probeDatabaseURL(databaseURL) {
  if (!databaseURL) {
    return false;
  }

  try {
    const response = await withTimeout(fetch(`${databaseURL}/.json`, {
      method: "GET",
      cache: "no-store"
    }), 4500);

    // A valid RTDB endpoint may still return auth-related errors if rules are locked down.
    return response.status !== 404;
  } catch (error) {
    console.warn(`Realtime Database probe failed for ${databaseURL}`, error);
    return false;
  }
}

function snapshotToArray(snapshot, fallbackKey) {
  const items = [];

  snapshot.forEach((child) => {
    const value = child.val() || {};
    items.push({
      [fallbackKey]: value[fallbackKey] || child.key,
      ...value
    });
  });

  return items.sort((first, second) => {
    const left = new Date(second.approvedAt || second.submittedAt || 0).getTime();
    const right = new Date(first.approvedAt || first.submittedAt || 0).getTime();
    return left - right;
  });
}

function formatDate(value) {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
      });
}

function createRequestId() {
  return `REQ-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
}

function createIncidentId() {
  return `INC-${Date.now().toString().slice(-7)}-${Math.floor(100 + Math.random() * 900)}`;
}

function createHealthUpdateId() {
  return `HUP-${Date.now().toString().slice(-7)}-${Math.floor(100 + Math.random() * 900)}`;
}

function findRecord(requestId, studentId) {
  if (requestId) {
    return appState.requests.find((item) => item.requestId === requestId) || null;
  }

  if (studentId) {
    return appState.students.find((item) => item.studentId === studentId) || null;
  }

  return null;
}

async function findStudentByQuery(query) {
  const normalizedQuery = cleanText(query);
  if (!normalizedQuery) {
    return null;
  }

  if (!appState.students.length) {
    appState.students = await storageService.getStudents();
    rebuildStudentIndex();
  }

  const upperQuery = normalizedQuery.toUpperCase();
  const digitsQuery = normalizePhone(normalizedQuery);
  const extractedStudentId = extractStudentId(normalizedQuery);
  const exactId = appState.studentIndex.byId[(extractedStudentId || upperQuery).toUpperCase()];
  if (exactId) {
    return exactId;
  }

  if (digitsQuery && appState.studentIndex.byPhone[digitsQuery]) {
    return appState.studentIndex.byPhone[digitsQuery];
  }

  const exactName = appState.studentIndex.byName[normalizedQuery.toLowerCase()];
  if (exactName) {
    return exactName;
  }

  if (upperQuery.startsWith("SKX-") || extractedStudentId.startsWith("SKX-")) {
    const directMatch = await storageService.getStudentById((extractedStudentId || upperQuery).toUpperCase());
    if (directMatch) {
      return directMatch;
    }
  }

  return appState.students.find((student) => {
    const personalPhone = normalizePhone(student.personalPhone);
    const fatherPhone = normalizePhone(student.fatherPhone);
    const motherPhone = normalizePhone(student.motherPhone);

    return student.studentId === upperQuery
      || (digitsQuery && personalPhone === digitsQuery)
      || (digitsQuery && fatherPhone === digitsQuery)
      || (digitsQuery && motherPhone === digitsQuery);
  }) || findStudentByName(normalizedQuery);
}

function findStudentByName(query) {
  const matches = appState.students.filter((student) => {
    return cleanText(student.name).toLowerCase().includes(query.toLowerCase());
  });

  if (matches.length === 1) {
    return matches[0];
  }

  return null;
}

function cleanText(value) {
  return String(value || "").trim();
}

function capitalize(value) {
  const input = cleanText(value);
  return input ? `${input.charAt(0).toUpperCase()}${input.slice(1)}` : "";
}

function normalizePhone(value) {
  return String(value || "").replace(/\D/g, "");
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function tryParseJson(value) {
  try {
    return JSON.parse(value);
  } catch (error) {
    return null;
  }
}

function hashPassword(value) {
  let hash = 5381;
  const input = String(value || "");

  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 33) ^ input.charCodeAt(index);
  }

  return `skx-${(hash >>> 0).toString(16)}`;
}

const storageService = {
  async saveRequest(record) {
    if (appState.firebaseReady) {
      await appState.db.ref(`requests/${record.requestId}`).set(record);
      return;
    }

    const database = readLocalDatabase();
    database.requests[record.requestId] = record;
    writeLocalDatabase(database);
  },

  async updateRequest(requestId, updates) {
    if (appState.firebaseReady) {
      await appState.db.ref(`requests/${requestId}`).update(updates);
      return;
    }

    const database = readLocalDatabase();
    database.requests[requestId] = {
      ...(database.requests[requestId] || {}),
      ...updates
    };
    writeLocalDatabase(database);
  },

  async getRequests() {
    if (appState.firebaseReady) {
      const snapshot = await appState.db.ref("requests").once("value");
      return snapshotToArray(snapshot, "requestId");
    }

    const database = readLocalDatabase();
    return Object.values(database.requests).sort(sortByRecent);
  },

  async saveStudent(student) {
    if (appState.firebaseReady) {
      await appState.db.ref(`students/${student.studentId}`).set(student);
      return;
    }

    const database = readLocalDatabase();
    database.students[student.studentId] = student;
    writeLocalDatabase(database);
  },

  async saveIncident(report) {
    if (appState.firebaseReady) {
      await appState.db.ref(`incidents/${report.incidentId}`).set(report);
      return;
    }

    const database = readLocalDatabase();
    database.incidents[report.incidentId] = report;
    writeLocalDatabase(database);
  },

  async saveHealthUpdate(updateRecord) {
    if (appState.firebaseReady) {
      await appState.db.ref(`healthUpdates/${updateRecord.updateId}`).set(updateRecord);
      return;
    }

    const database = readLocalDatabase();
    database.healthUpdates[updateRecord.updateId] = updateRecord;
    writeLocalDatabase(database);
  },

  async updateStudent(studentId, updates) {
    if (appState.firebaseReady) {
      await appState.db.ref(`students/${studentId}`).update(updates);
      return;
    }

    const database = readLocalDatabase();
    database.students[studentId] = {
      ...(database.students[studentId] || {}),
      ...updates
    };
    writeLocalDatabase(database);
  },

  async getStudents() {
    if (appState.firebaseReady) {
      const snapshot = await appState.db.ref("students").once("value");
      return snapshotToArray(snapshot, "studentId");
    }

    const database = readLocalDatabase();
    return Object.values(database.students).sort(sortByRecent);
  },

  async getStudentById(studentId) {
    if (!studentId) {
      return null;
    }

    if (appState.firebaseReady) {
      const snapshot = await appState.db.ref(`students/${studentId}`).once("value");
      return snapshot.exists() ? snapshot.val() : null;
    }

    const database = readLocalDatabase();
    return database.students[studentId] || null;
  },

  async nextStudentId() {
    if (appState.firebaseReady) {
      const lastStudentNumberRef = appState.db.ref("meta/lastStudentNumber");
      const snapshot = await lastStudentNumberRef.once("value");
      const nextNumber = Number(snapshot.val() || 1040) + 1;
      await lastStudentNumberRef.set(nextNumber);
      return `SKX-${String(nextNumber).padStart(4, "0")}`;
    }

    const database = readLocalDatabase();
    database.meta.lastStudentNumber += 1;
    writeLocalDatabase(database);
    return `SKX-${String(database.meta.lastStudentNumber).padStart(4, "0")}`;
  },

  async getMeta() {
    if (appState.firebaseReady) {
      const snapshot = await appState.db.ref("meta").once("value");
      return snapshot.exists() ? snapshot.val() : {};
    }

    const database = readLocalDatabase();
    return database.meta || {};
  },

  async updateMeta(updates) {
    if (appState.firebaseReady) {
      await appState.db.ref("meta").update(updates);
      return;
    }

    const database = readLocalDatabase();
    database.meta = {
      ...(database.meta || {}),
      ...updates
    };
    writeLocalDatabase(database);
  }
};

function readLocalDatabase() {
  const fallback = {
    requests: {},
    students: {},
    incidents: {},
    healthUpdates: {},
    meta: {
      lastStudentNumber: 1040,
      priorityStudentId: "",
      priorityUpdatedAt: ""
    }
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw);
    return {
      ...fallback,
      ...parsed,
      meta: {
        ...fallback.meta,
        ...(parsed.meta || {})
      },
      incidents: {
        ...fallback.incidents,
        ...(parsed.incidents || {})
      },
      healthUpdates: {
        ...fallback.healthUpdates,
        ...(parsed.healthUpdates || {})
      }
    };
  } catch (error) {
    console.error("Failed to read local database:", error);
    return fallback;
  }
}

function writeLocalDatabase(database) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
}

function sortByRecent(first, second) {
  const secondDate = new Date(second.approvedAt || second.submittedAt || 0).getTime();
  const firstDate = new Date(first.approvedAt || first.submittedAt || 0).getTime();
  return secondDate - firstDate;
}
