/*
  Program name: MIS3371 homework4.js
  Name: Karen Wu
  Date Last Edited: 05/08/2026
  Version: 4.0
  Description: Extends HW3 validation with:
               - Fetch API (loads states from states.json)
               - Cookie usage (fname tracking, 48-hr expiry)
               - localStorage (saves/restores all non-secure fields)
               - Remember Me checkbox control
*/

// ═══════════════════════════════════════════
//  COOKIE HELPERS
// ═══════════════════════════════════════════
function setCookie(name, value, hours) {
  const exp = new Date();
  exp.setTime(exp.getTime() + hours * 3600 * 1000);
  document.cookie = name + "=" + encodeURIComponent(value) +
                    "; expires=" + exp.toUTCString() + "; path=/";
}

function getCookie(name) {
  const key = name + "=";
  for (let c of document.cookie.split(';')) {
    c = c.trim();
    if (c.startsWith(key)) return decodeURIComponent(c.substring(key.length));
  }
  return null;
}

function deleteCookie(name) {
  document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
}

// ═══════════════════════════════════════════
//  LOCAL STORAGE HELPERS
// ═══════════════════════════════════════════
const LS = "wumed_"; // app-scoped prefix

// Fields safe to store (excludes SSN, pword, conPassword)
const LS_FIELDS = [
  "firstName","middleInt","lastName","DOB",
  "address1","address2","city","state","zip","email",
  "userId","notes","range"
];

function lsSave(id) {
  const el = document.getElementById(id);
  if (el) localStorage.setItem(LS + id, el.value);
}

function lsLoad(id) {
  const val = localStorage.getItem(LS + id);
  if (val === null) return;
  const el = document.getElementById(id);
  if (!el) return;
  el.value = val;
  if (id === "range") updateSlider(val);
}

function lsSaveCheckboxGroup(name) {
  const vals = [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(c => c.value);
  localStorage.setItem(LS + name, JSON.stringify(vals));
}

function lsLoadCheckboxGroup(name) {
  const raw = localStorage.getItem(LS + name);
  if (!raw) return;
  try {
    const vals = JSON.parse(raw);
    document.querySelectorAll(`input[name="${name}"]`).forEach(cb => {
      cb.checked = vals.includes(cb.value);
    });
  } catch (e) { /* skip */ }
}

function lsSaveRadio(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  if (el) localStorage.setItem(LS + name, el.value);
}

function lsLoadRadio(name) {
  const val = localStorage.getItem(LS + name);
  if (!val) return;
  const el = document.querySelector(`input[name="${name}"][value="${val}"]`);
  if (el) el.checked = true;
}

function lsClearAll() {
  LS_FIELDS.forEach(f => localStorage.removeItem(LS + f));
  ["conditions","Reason"].forEach(n => localStorage.removeItem(LS + n));
}

function lsRestoreAll() {
  LS_FIELDS.forEach(f => lsLoad(f));
  lsLoadCheckboxGroup("conditions");
  lsLoadRadio("Reason");
}

// ═══════════════════════════════════════════
//  FETCH API — Load states from states.json
// ═══════════════════════════════════════════
async function loadStates() {
  const sel = document.getElementById("state");
  if (!sel) return;
  const savedVal = sel.value; // preserve any value already set (e.g. from localStorage)

  try {
    const res = await fetch("states.json");
    if (!res.ok) throw new Error("HTTP " + res.status);
    const states = await res.json();

    sel.innerHTML = '<option value="">-- Please Select One --</option>';
    states.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.value;
      opt.textContent = s.label;
      sel.appendChild(opt);
    });

    if (savedVal) sel.value = savedVal; // restore after rebuild
    console.log("States loaded via Fetch API ✓");
  } catch (err) {
    console.error("Fetch API failed:", err);
    const errSpan = document.getElementById("err-state");
    if (errSpan) errSpan.textContent = "Could not load state list.";
  }
}

// ═══════════════════════════════════════════
//  HW3 — UI Helpers (unchanged)
// ═══════════════════════════════════════════
function displayTodayDate() {
  const el = document.getElementById("today-display");
  if (el) el.textContent = "Today: " + new Date().toLocaleDateString();
}

function setDateLimits() {
  let today = new Date();
  let minD = new Date(); minD.setFullYear(today.getFullYear() - 120);
  let dob = document.getElementById("DOB");
  dob.max = today.toISOString().split("T")[0];
  dob.min = minD.toISOString().split("T")[0];
}

function updateSlider(val) {
  document.getElementById("sliderValue").textContent = val;
}

function showError(id, msg) { document.getElementById("err-" + id).textContent = msg; }
function clearError(id)      { document.getElementById("err-" + id).textContent = "";  }

// ═══════════════════════════════════════════
//  HW3 — Validation Functions (unchanged)
// ═══════════════════════════════════════════
function validateFirstName() {
  let val = document.getElementById("firstName").value.trim();
  if (!val) { showError("firstName","Required."); return false; }
  if (!/^[A-Za-z'\-]{1,30}$/.test(val)) { showError("firstName","Letters, apostrophes, dashes only."); return false; }
  clearError("firstName"); return true;
}

function validateLastName() {
  let val = document.getElementById("lastName").value.trim();
  if (!val) { showError("lastName","Required."); return false; }
  if (!/^[A-Za-z'\-]{1,30}$/.test(val)) { showError("lastName","Letters, apostrophes, dashes only."); return false; }
  clearError("lastName"); return true;
}

function validateDOB() {
  let val = document.getElementById("DOB").value;
  if (!val) { showError("DOB","Required."); return false; }
  let d = new Date(val), t = new Date(), m = new Date(); m.setFullYear(t.getFullYear() - 120);
  if (d > t || d < m) { showError("DOB","Invalid date range."); return false; }
  clearError("DOB"); return true;
}

function formatSSN() {
  let el = document.getElementById("SSN");
  let val = el.value.replace(/\D/g,"");
  let fmt = val;
  if (val.length > 3 && val.length <= 5) fmt = val.slice(0,3)+"-"+val.slice(3);
  else if (val.length > 5)               fmt = val.slice(0,3)+"-"+val.slice(3,5)+"-"+val.slice(5,9);
  el.value = fmt;
  validateSSN();
}

function validateSSN() {
  let val = document.getElementById("SSN").value;
  if (!/^\d{3}-\d{2}-\d{4}$/.test(val)) { showError("SSN","Requires 9 digits."); return false; }
  clearError("SSN"); return true;
}

function validateAddress1() {
  let val = document.getElementById("address1").value.trim();
  if (val.length < 2) { showError("address1","Required (min 2 chars)."); return false; }
  clearError("address1"); return true;
}

function validateCity() {
  let val = document.getElementById("city").value.trim();
  if (val.length < 2) { showError("city","Required."); return false; }
  clearError("city"); return true;
}

function validateState() {
  if (!document.getElementById("state").value) { showError("state","Required."); return false; }
  clearError("state"); return true;
}

function validateZip() {
  let val = document.getElementById("zip").value.trim();
  if (!/^\d{5}$/.test(val)) { showError("zip","Must be exactly 5 digits."); return false; }
  clearError("zip"); return true;
}

function validateEmail() {
  let el = document.getElementById("email");
  el.value = el.value.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value)) { showError("email","Invalid format."); return false; }
  clearError("email"); return true;
}

function validateReason() {
  if (!document.querySelector('input[name="Reason"]:checked')) { showError("Reason","Required."); return false; }
  clearError("Reason"); return true;
}

function validateUserId() {
  let el = document.getElementById("userId");
  let val = el.value.toLowerCase(); el.value = val;
  if (val.length < 5 || val.length > 20) { showError("userId","5 to 20 chars."); return false; }
  if (/^[0-9]/.test(val))                { showError("userId","Cannot start with a number."); return false; }
  if (!/^[a-z_][a-z0-9_\-]{4,19}$/.test(val)) { showError("userId","Letters, numbers, -, _ only."); return false; }
  clearError("userId"); return true;
}

function validatePassword() {
  let pw = document.getElementById("pword").value;
  let uid = document.getElementById("userId").value.toLowerCase();
  if (pw.length < 8)                                              { showError("pword","Min 8 chars."); return false; }
  if (!/[A-Z]/.test(pw)||!/[a-z]/.test(pw)||!/[0-9]/.test(pw)) { showError("pword","Need 1 upper, 1 lower, 1 digit."); return false; }
  if (pw.toLowerCase() === uid && uid !== "")                     { showError("pword","Cannot equal User ID."); return false; }
  clearError("pword"); return true;
}

function validateConfirmPassword() {
  if (document.getElementById("pword").value !== document.getElementById("conPassword").value) {
    showError("conPassword","Passwords do not match."); return false;
  }
  clearError("conPassword"); return true;
}

function validateNotes() {
  if (/"/.test(document.getElementById("notes").value)) { showError("notes","No double quotes."); return false; }
  clearError("notes"); return true;
}

function validateAll() {
  let v1=validateFirstName(), v2=validateLastName(), v3=validateDOB(), v4=validateSSN();
  let v5=validateAddress1(), v6=validateCity(), v7=validateState(), v8=validateZip();
  let v9=validateEmail(), v10=validateReason(), v11=validateUserId();
  let v12=validatePassword(), v13=validateConfirmPassword(), v14=validateNotes();
  return (v1&&v2&&v3&&v4&&v5&&v6&&v7&&v8&&v9&&v10&&v11&&v12&&v13&&v14);
}

function runValidation() {
  let isValid = validateAll();
  let msg = document.getElementById("globalMsg");
  let subBtn = document.getElementById("submitBtn");
  let valBtn = document.getElementById("validateBtn");

  if (isValid) {
    msg.textContent = "All fields are valid! You may now submit.";
    msg.style.color = "green";
    valBtn.style.display = "none";
    subBtn.style.display = "inline-block";
  } else {
    msg.textContent = "Please fix the errors highlighted above.";
    msg.style.color = "#c0392b";
    valBtn.style.display = "inline-block";
    subBtn.style.display = "none";
  }
}

// ═══════════════════════════════════════════
//  REMEMBER ME — save or clear on toggle
// ═══════════════════════════════════════════
function handleRememberMe() {
  const cb = document.getElementById("rememberMe");
  if (!cb.checked) {
    deleteCookie("fname");
    lsClearAll();
  } else {
    // Re-save current state
    const fn = document.getElementById("firstName").value.trim();
    if (fn) setCookie("fname", fn, 48);
    LS_FIELDS.forEach(f => lsSave(f));
    lsSaveCheckboxGroup("conditions");
    lsSaveRadio("Reason");
  }
}

// ═══════════════════════════════════════════
//  COOKIE & STORAGE INIT (runs after fetch)
// ═══════════════════════════════════════════
function initCookieAndStorage() {
  const existingName = getCookie("fname");
  const welcomeEl   = document.getElementById("welcome-msg");
  const newUserLine = document.getElementById("new-user-line");

  if (existingName) {
    // ── Returning user ──
    welcomeEl.textContent = "Welcome back, " + existingName + "!";
    document.getElementById("firstName").value = existingName;
    lsRestoreAll(); // restore all localStorage into form

    newUserLine.style.display = "block";
    newUserLine.innerHTML =
      'Not <strong>' + existingName + '</strong>? ' +
      '<a id="restart-btn">Click HERE to start as a new user.</a>';

    document.getElementById("restart-btn").addEventListener("click", function () {
      deleteCookie("fname");
      lsClearAll();
      document.getElementById("regForm").reset();
      document.querySelectorAll(".err").forEach(e => e.textContent = "");
      document.getElementById("globalMsg").textContent = "";
      document.getElementById("submitBtn").style.display = "none";
      document.getElementById("validateBtn").style.display = "inline-block";
      updateSlider(1);
      welcomeEl.textContent = "Welcome, New User!";
      newUserLine.style.display = "none";
    });

  } else {
    // ── First-time visitor ──
    welcomeEl.textContent = "Welcome, New User!";
  }
}

// ═══════════════════════════════════════════
//  ATTACH ALL EVENT LISTENERS
// ═══════════════════════════════════════════
function attachListeners() {
  const remCb = document.getElementById("rememberMe");

  document.getElementById("firstName").addEventListener("input", validateFirstName);
  document.getElementById("lastName").addEventListener("input", validateLastName);
  document.getElementById("DOB").addEventListener("input", validateDOB);
  document.getElementById("SSN").addEventListener("input", formatSSN);
  document.getElementById("address1").addEventListener("input", validateAddress1);
  document.getElementById("city").addEventListener("input", validateCity);
  document.getElementById("state").addEventListener("change", validateState);
  document.getElementById("zip").addEventListener("input", validateZip);
  document.getElementById("email").addEventListener("input", validateEmail);
  document.querySelectorAll('input[name="Reason"]').forEach(r => r.addEventListener("change", validateReason));
  document.getElementById("userId").addEventListener("input", validateUserId);
  document.getElementById("pword").addEventListener("input", validatePassword);
  document.getElementById("conPassword").addEventListener("input", validateConfirmPassword);
  document.getElementById("notes").addEventListener("input", validateNotes);

  // Hide submit button if form changes after validation
  document.getElementById("regForm").addEventListener("input", function() {
    document.getElementById("submitBtn").style.display = "none";
    document.getElementById("validateBtn").style.display = "inline-block";
    document.getElementById("globalMsg").textContent = "";
  });

  // ── localStorage save on blur (non-secure fields only) ──
  LS_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("blur", function() {
      if (remCb.checked) {
        lsSave(id);
        // When firstName is saved, also set/update the cookie
        if (id === "firstName" && this.value.trim()) {
          setCookie("fname", this.value.trim(), 48);
          document.getElementById("welcome-msg").textContent =
            "Welcome back, " + this.value.trim() + "!";
        }
      }
    });
  });

  // Checkboxes + radios save on change
  document.querySelectorAll('input[name="conditions"]').forEach(cb => {
    cb.addEventListener("change", () => { if (remCb.checked) lsSaveCheckboxGroup("conditions"); });
  });
  document.querySelectorAll('input[name="Reason"]').forEach(r => {
    r.addEventListener("change", () => { if (remCb.checked) lsSaveRadio("Reason"); });
  });

  // Slider save on change
  document.getElementById("range").addEventListener("change", function() {
    updateSlider(this.value);
    if (remCb.checked) lsSave("range");
  });

  // Remember Me toggle
  remCb.addEventListener("change", handleRememberMe);
}

// ═══════════════════════════════════════════
//  DOM READY — entry point
// ═══════════════════════════════════════════
document.addEventListener("DOMContentLoaded", function () {
  displayTodayDate();
  setDateLimits();
  updateSlider(1);

  // Fetch states first, THEN init cookie/storage (so restored state value lands after options exist)
  loadStates().then(() => {
    initCookieAndStorage();
  });

  attachListeners();
});
