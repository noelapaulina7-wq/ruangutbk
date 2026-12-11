// ==========================================
// RUANGUTBK - ADMIN LAYOUT
// ==========================================

const adminMenu = [
  {
    title: "Dashboard",
    icon: "bi-grid-1x2-fill",
    link: "pages/dashboard.html",
  },
  {
    title: "Kelola Materi",
    icon: "bi-book-half",
    link: "pages/manage-courses.html",
  },
  {
    title: "Data Pengajar",
    icon: "bi-people",
    link: "pages/instructors.html",
  },
  {
    title: "Data Siswa",
    icon: "bi-mortarboard",
    link: "pages/students.html",
  },
  {
    title: "Bank Soal",
    icon: "bi-journal-text",
    link: "pages/questions.html",
  },
  {
    title: "Paket Tryout",
    icon: "bi-stopwatch",
    link: "pages/tryout-packages.html",
  },
  {
    title: "Laporan",
    icon: "bi-bar-chart-line",
    link: "pages/reports.html",
  },
];

// ==========================================
// MENENTUKAN LOKASI HALAMAN
// ==========================================

const currentPath = window.location.pathname;
const currentPage = currentPath.split("/").pop();
const isPagesFolder = currentPath.includes("/pages/");

// ==========================================
// MEMBUAT LINK MENU
// ==========================================

function getAdminLink(link) {
  if (isPagesFolder) {
    return link.startsWith("pages/")
      ? link.replace("pages/", "")
      : "../" + link;
  }

  return link;
}

// ==========================================
// MEMBUAT SIDEBAR
// ==========================================

function renderAdminSidebar() {
  const sidebar = document.getElementById("adminSidebar");

  if (!sidebar) return;

  sidebar.innerHTML = `
    <a href="${isPagesFolder ? "../index.html" : "index.html"}" class="admin-brand">
      <i class="bi bi-mortarboard-fill"></i>
      Ruang<span>UTBK</span>
    </a>

    <div class="sidebar-label">
      MENU UTAMA
    </div>

    <nav class="sidebar-menu">
      ${adminMenu
        .map((menu) => {
          const menuPage = menu.link.split("/").pop();
          const active = currentPage === menuPage ? "active" : "";

          return `
            <a href="${getAdminLink(menu.link)}"
               class="sidebar-link ${active}">
              <i class="bi ${menu.icon}"></i>
              <span>${menu.title}</span>
            </a>
          `;
        })
        .join("")}
    </nav>

    <div class="sidebar-bottom">
      <a href="${isPagesFolder ? "../index.html" : "index.html"}" class="sidebar-link">
        <i class="bi bi-box-arrow-left"></i>
        <span>Kembali ke Website</span>
      </a>
    </div>
  `;
}

// ==========================================
// MENJALANKAN SIDEBAR
// ==========================================

renderAdminSidebar();
