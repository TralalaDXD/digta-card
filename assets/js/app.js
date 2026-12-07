/**
 * DIGTA Greeting Card Catalog - Modular Vanilla JS
 * Mengelola tema gelap/terang, data katalog statis, pencarian/filter, dan modal pratinjau.
 */

// 1. Konfigurasi Aset Logo (Opsional: isi kedua path jika memakai 2 file SVG berbeda untuk Light & Dark Mode)
const LOGO_CONFIG = {
  light: "assets/images/digta-lockup-horizontal.svg",
  dark: "assets/images/digta-lockup-horizontal-dark.svg"
};

// 2. Data katalog dibuat otomatis oleh scripts/build-catalog.mjs (data/cards.json)
const DATA_URL = "data/cards.json";
let CARDS_DATA = [];

// Helper: escape teks dari card.json sebelum disisipkan ke HTML
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

// State Aplikasi
let activeCategory = "all";
let searchQuery = "";

// Elemen DOM
const htmlEl = document.documentElement;
const themeToggleBtn = document.getElementById("themeToggle");
const brandLogoImg = document.getElementById("brandLogoImg");
const searchInput = document.getElementById("searchInput");
const filterBar = document.querySelector(".filter-bar");
const catalogGrid = document.getElementById("catalogGrid");
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");
const resetFilterBtn = document.getElementById("resetFilterBtn");

// Elemen Modal
const previewModal = document.getElementById("previewModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalImage = document.getElementById("modalImage");
const modalCategory = document.getElementById("modalCategory");
const modalCode = document.getElementById("modalCode");
const modalTitle = document.getElementById("modalTitle");
const modalDescription = document.getElementById("modalDescription");
const btnLiveDemo = document.getElementById("btnLiveDemo");
const btnDiscuss = document.getElementById("btnDiscuss");

// ==========================================================================
// Theme Management (Light / Dark Mode)
// ==========================================================================
function applyTheme(theme) {
  htmlEl.setAttribute("data-theme", theme);
  localStorage.setItem("digta-theme", theme);

  if (brandLogoImg) {
    brandLogoImg.src = theme === "dark" ? LOGO_CONFIG.dark : LOGO_CONFIG.light;
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem("digta-theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    applyTheme(savedTheme);
    return;
  }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark ? "dark" : "light");
}

themeToggleBtn.addEventListener("click", () => {
  const current = htmlEl.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

// ==========================================================================
// Render Catalog
// ==========================================================================
function getFilteredCards() {
  return CARDS_DATA.filter((card) => {
    const matchesCategory = activeCategory === "all" || card.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      card.title.toLowerCase().includes(q) ||
      card.category.toLowerCase().includes(q) ||
      card.code.toLowerCase().includes(q) ||
      card.description.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });
}

function renderCatalog() {
  const filtered = getFilteredCards();
  catalogGrid.innerHTML = "";

  if (filtered.length === 0) {
    emptyState.classList.remove("hidden");
    resultCount.textContent = "0 desain ditemukan";
    return;
  }

  emptyState.classList.add("hidden");
  resultCount.textContent = `Menampilkan ${filtered.length} dari ${CARDS_DATA.length} desain`;

  filtered.forEach((card) => {
    const article = document.createElement("article");
    article.className = "card-item";
    article.setAttribute("tabindex", "0");
    article.setAttribute("role", "button");
    article.setAttribute("aria-label", `Pratinjau desain ${card.title}`);

    article.innerHTML = `
      <div class="card-thumb">
        <img src="${esc(card.image)}" alt="${esc(card.title)}" loading="lazy">
        <span class="card-code-tag">${esc(card.code)}</span>
      </div>
      <div class="card-body">
        <span class="card-category">${esc(card.category)}</span>
        <h3 class="card-title">${esc(card.title)}</h3>
        <p class="card-excerpt">${esc(card.description)}</p>
        <span class="card-footer-link">
          Lihat Pratinjau &rarr;
        </span>
      </div>
    `;

    article.addEventListener("click", () => openModal(card));
    article.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal(card);
      }
    });

    catalogGrid.appendChild(article);
  });
}

// ==========================================================================
// Modal Preview
// ==========================================================================
function openModal(card) {
  modalImage.src = card.image;
  modalImage.alt = `Pratinjau ${card.title}`;
  modalCategory.textContent = card.category;
  modalCode.textContent = card.code;
  modalTitle.textContent = card.title;
  modalDescription.textContent = card.description;

  btnLiveDemo.setAttribute("href", card.demoUrl || "#");
  btnLiveDemo.setAttribute("target", "_blank");
  btnLiveDemo.setAttribute("rel", "noopener");
  btnDiscuss.setAttribute("href", card.discussUrl || "#");
  if (card.discussUrl && card.discussUrl !== "#") {
    btnDiscuss.setAttribute("target", "_blank");
    btnDiscuss.setAttribute("rel", "noopener");
  } else {
    btnDiscuss.removeAttribute("target");
  }

  previewModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  closeModalBtn.focus();
}

function closeModal() {
  previewModal.classList.add("hidden");
  document.body.style.overflow = "";
}

closeModalBtn.addEventListener("click", closeModal);

previewModal.addEventListener("click", (e) => {
  if (e.target === previewModal) {
    closeModal();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !previewModal.classList.contains("hidden")) {
    closeModal();
  }
});

// ==========================================================================
// Filter & Search Listeners (tombol kategori dibuat dari data/cards.json)
// ==========================================================================
function setActiveFilter(category) {
  activeCategory = category;
  filterBar.querySelectorAll(".filter-btn").forEach((b) => {
    const isActive = b.dataset.category === category;
    b.classList.toggle("active", isActive);
    b.setAttribute("aria-selected", isActive ? "true" : "false");
  });
}

function renderFilters() {
  const categories = [...new Set(CARDS_DATA.map((c) => c.category))];
  filterBar.innerHTML = "";
  ["all", ...categories].forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-btn";
    btn.dataset.category = cat;
    btn.setAttribute("role", "tab");
    btn.textContent = cat === "all" ? "Semua" : cat;
    btn.addEventListener("click", () => {
      setActiveFilter(cat);
      renderCatalog();
    });
    filterBar.appendChild(btn);
  });
  setActiveFilter("all");
}

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  renderCatalog();
});

resetFilterBtn.addEventListener("click", () => {
  searchQuery = "";
  searchInput.value = "";
  setActiveFilter("all");
  renderCatalog();
});

// ==========================================================================
// Init
// ==========================================================================
document.getElementById("currentYear").textContent = new Date().getFullYear();
initTheme();

async function loadCatalog() {
  try {
    const res = await fetch(DATA_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    CARDS_DATA = await res.json();
  } catch (err) {
    console.error("Gagal memuat katalog:", err);
    CARDS_DATA = [];
    resultCount.textContent =
      "Data katalog belum tersedia. Jalankan scripts/build-catalog.mjs atau deploy lewat GitHub Actions / Cloudflare Pages.";
    renderFilters();
    return;
  }
  renderFilters();
  renderCatalog();
}

loadCatalog();
