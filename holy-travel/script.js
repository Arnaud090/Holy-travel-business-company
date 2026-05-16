// Protect admin page
if (window.location.pathname.includes("admin.html")) {
  const loggedIn = localStorage.getItem("adminLoggedIn");

  if (loggedIn !== "true") {
    window.location.href = "admin-login.html";
  }
}

// Firebase Imports
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/12.3.0/firebase-firestore.js";

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyA13ioV1N-f_qLt4Q_I-Wp1Ssf-f2k9w0Y",
  authDomain: "holy-travel.firebaseapp.com",
  projectId: "holy-travel",
  storageBucket: "holy-travel.firebasestorage.app",
  messagingSenderId: "754313867566",
  appId: "1:754313867566:web:598a07a0c2c84c20398abf",
  measurementId: "G-4WJEYF52FN"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// QR Code
if (document.getElementById("qrcode")) {
  new QRCode(document.getElementById("qrcode"), {
    text: window.location.origin + "/register.html",
    width: 200,
    height: 200,
    colorDark: "#00ff99",
    colorLight: "#ffffff"
  });
}

// FORM LOGIC
const form = document.getElementById("registrationForm");

if (form) {
  const carOption = document.getElementById("carOption");
  const plateContainer = document.getElementById("plateContainer");

  carOption.addEventListener("change", () => {
    if (carOption.value === "Own Car") {
      plateContainer.style.display = "block";
    } else {
      plateContainer.style.display = "none";
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = document.querySelector(".submit-btn");
    submitBtn.innerHTML = "Loading...";

    const userData = {
      name: document.getElementById("name").value,
      email: document.getElementById("email").value,
      phone: document.getElementById("phone").value,
      carOption: carOption.value,
      plate: document.getElementById("plate").value || ""
    };

    try {
      await addDoc(collection(db, "registrations"), userData);

      document.getElementById("successMessage").style.display = "block";

      form.reset();
      plateContainer.style.display = "none";

      setTimeout(() => {
        document.getElementById("successMessage").style.display = "none";
      }, 3000);

    } catch (error) {
      alert(error.message);
    }

    submitBtn.innerHTML = "Register";
  });
}

// ADMIN DASHBOARD
const usersList = document.getElementById("usersList");

if (usersList) {
  loadUsers();
}

// FIXED LOAD USERS
async function loadUsers() {
  usersList.innerHTML = "";

  const querySnapshot = await getDocs(collection(db, "registrations"));

  let total = 0;

  querySnapshot.forEach((docSnap) => {
    total++;

    const user = docSnap.data();
    const userId = docSnap.id;

    usersList.innerHTML += `
      <div class="user-card">
        <div style="display:flex; align-items:center; gap:12px;">
          <input
            type="checkbox"
            class="select-user"
            value="${userId}"
            id="select-${userId}"
          />
          <label for="select-${userId}" style="cursor:pointer;">&nbsp;</label>
          <h3 style="margin:0;">${user.name}</h3>
        </div>

        <p><strong>Phone:</strong> ${user.phone}</p>
        <p><strong>Car:</strong> ${user.carOption}</p>
        <p><strong>Plate:</strong> ${user.plate || "No Plate"}</p>

        <button class="pdf-btn"
          onclick="downloadPDF(
            '${user.name}',
            '${user.phone}',
            '${user.carOption}',
            '${user.plate || "No Plate"}'
          )">
          Download Driver PDF
        </button>

        <button class="delete-btn"
          onclick="deleteUser('${userId}')">
          Delete
        </button>
      </div>
    `;
  });

  document.getElementById("totalUsers").innerText = total;
}

// DELETE USER (FIXED)
window.deleteUser = async (id) => {
  await deleteDoc(doc(db, "registrations", id));
  loadUsers();
};

// DOWNLOAD SELECTED (BATCH) PDF
const downloadBtn = document.getElementById("downloadSelectedPdfBtn");

if (downloadBtn) {
  downloadBtn.addEventListener("click", async () => {
    const checked = Array.from(document.querySelectorAll(".select-user:checked"));
    const selectedIds = checked.map((el) => el.value);

    if (selectedIds.length === 0) {
      alert("Select at least one profile.");
      return;
    }

    // Fetch all registrations once, then filter locally by selectedIds.
    const querySnapshot = await getDocs(collection(db, "registrations"));
    const selectedUsers = [];

    querySnapshot.forEach((docSnap) => {
      if (selectedIds.includes(docSnap.id)) {
        selectedUsers.push({ id: docSnap.id, ...docSnap.data() });
      }
    });

    if (selectedUsers.length === 0) {
      alert("No valid selected profiles found.");
      return;
    }

    downloadSelectedPDF(selectedUsers);
  });
}

function downloadSelectedPDF(selectedUsers) {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF();

  const pageWidth = pdf.internal.pageSize.getWidth();
  const left = 20;
  let y = 20;
  const lineGap = 12;

  pdf.setFontSize(18);
  pdf.text("Holy Travel Business Company", left, y);
  y += 12;
  pdf.setFontSize(12);
  pdf.text(`Selected Profiles: ${selectedUsers.length}`, left, y);
  y += 10;

  selectedUsers.forEach((u, index) => {
    // New page if not enough space
    const minHeightNeeded = 70;
    if (y + minHeightNeeded > pdf.internal.pageSize.getHeight()) {
      pdf.addPage();
      y = 20;
    }

    pdf.setFontSize(14);
    pdf.text(`Profile ${index + 1}`, left, y);
    y += lineGap;

    pdf.setFontSize(12);
    pdf.text(`Driver Name: ${u.name || ""}`, left, y);
    y += lineGap;
    pdf.text(`Phone Number: ${u.phone || ""}`, left, y);
    y += lineGap;
    pdf.text(`Car Option: ${u.carOption || ""}`, left, y);
    y += lineGap;
    pdf.text(`Plate Number: ${u.plate || "No Plate"}`, left, y);
    y += lineGap;

    // Separator
    if (y + 12 > pdf.internal.pageSize.getHeight() && index !== selectedUsers.length - 1) {
      pdf.addPage();
      y = 20;
    } else {
      pdf.setDrawColor(0);
      pdf.setLineWidth(0.2);
      pdf.line(15, y + 5, pageWidth - 15, y + 5);
      y += 12;
    }
  });

  pdf.save(`selected-profiles-${new Date().toISOString().slice(0, 10)}.pdf`);
}


// SEARCH
const search = document.getElementById("search");

if (search) {
  search.addEventListener("keyup", () => {
    const value = search.value.toLowerCase();
    const cards = document.querySelectorAll(".user-card");

    cards.forEach((card) => {
      card.style.display = card.innerText.toLowerCase().includes(value)
        ? "block"
        : "none";
    });
  });
}

// THEME TOGGLE
const toggle = document.getElementById("themeToggle");

if (toggle) {
  let dark = true;

  toggle.addEventListener("click", () => {
    dark = !dark;

    document.body.style.background = dark ? "#03150f" : "#f4f4f4";
    document.body.style.color = dark ? "white" : "black";
  });
}

// PDF DOWNLOAD (FIXED)
window.downloadPDF = (name, phone, car, plate) => {
  const { jsPDF } = window.jspdf;

  const doc = new jsPDF();

  doc.setFontSize(22);
  doc.text("Holy Travel Business Company", 20, 20);

  doc.setFontSize(14);
  doc.text(`Driver Name: ${name}`, 20, 50);
  doc.text(`Phone Number: ${phone}`, 20, 70);
  doc.text(`Car Option: ${car}`, 20, 90);
  doc.text(`Plate Number: ${plate}`, 20, 110);

  doc.save(`${name}-driver-card.pdf`);
};