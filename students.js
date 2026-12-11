document.addEventListener("DOMContentLoaded", () => {
  // =========================================
  // 1. ELEMENT HTML
  // =========================================

  const studentTableBody = document.getElementById("studentTableBody");
  const studentInfo = document.getElementById("studentInfo");

  const totalStudentsElement = document.getElementById("totalStudents");
  const registeredStudentsElement =
    document.getElementById("registeredStudents");

  const searchStudentInput = document.getElementById("searchStudent");
  const refreshStudentsBtn = document.getElementById("refreshStudents");
  const alertContainer = document.getElementById("alertContainer");

  let allStudents = [];
  let isLoading = false;

  // =========================================
  // 2. PENGAMAN HTML
  // =========================================

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      };

      return entities[character];
    });
  }

  // =========================================
  // 3. ALERT
  // =========================================

  function showAlert(message, type = "danger") {
    if (!alertContainer) return;

    alertContainer.innerHTML = `
      <div class="alert alert-${type} alert-dismissible fade show" role="alert">
        ${escapeHTML(message)}
        <button
          type="button"
          class="btn-close"
          data-bs-dismiss="alert"
          aria-label="Tutup"
        ></button>
      </div>
    `;
  }

  function clearAlert() {
    if (alertContainer) {
      alertContainer.innerHTML = "";
    }
  }

  // =========================================
  // 4. TAMPILAN LOADING
  // =========================================

  function renderLoading() {
    studentTableBody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center py-4">
          <div class="spinner-border spinner-border-sm text-primary"></div>
          <span class="ms-2">Memuat data siswa...</span>
        </td>
      </tr>
    `;

    studentInfo.textContent = "Sedang mengambil data siswa...";
  }

  // =========================================
  // 5. TAMPILAN ERROR
  // =========================================

  function renderError(message) {
    studentTableBody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center py-4 text-danger">
          <i class="bi bi-exclamation-circle fs-4 d-block mb-2"></i>
          Gagal memuat data siswa.
          <p class="small mb-0 mt-2">${escapeHTML(message)}</p>
        </td>
      </tr>
    `;

    studentInfo.textContent = "Terjadi kesalahan saat mengambil data.";

    totalStudentsElement.textContent = "-";
    registeredStudentsElement.textContent = "-";
  }

  // =========================================
  // 6. PEMERIKSAAN AKSES ADMIN
  // =========================================

  async function checkAdminAccess() {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabaseClient.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        window.location.href = "login.html";
        return false;
      }

      const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        throw profileError;
      }

      if (!profile || profile.role !== "admin") {
        alert("Halaman ini hanya dapat diakses oleh admin.");
        window.location.href = "student-dashboard.html";
        return false;
      }

      return true;
    } catch (error) {
      console.error("Pemeriksaan akses admin gagal:", error);

      showAlert(
        "Tidak dapat memverifikasi akses admin: " +
          (error.message || "Kesalahan tidak diketahui."),
        "danger",
      );

      studentTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center text-danger py-4">
            Akses admin tidak dapat diverifikasi.
          </td>
        </tr>
      `;

      return false;
    }
  }

  // =========================================
  // 7. STATISTIK SISWA
  // =========================================

  function updateStudentStatistics() {
    const total = allStudents.length;

    const registered = allStudents.filter((student) => {
      return Boolean(student.email && student.email.trim());
    }).length;

    totalStudentsElement.textContent = total;
    registeredStudentsElement.textContent = registered;
  }

  // =========================================
  // 8. FORMAT TANGGAL
  // =========================================

  function formatDate(dateValue) {
    if (!dateValue) return "-";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  // =========================================
  // 9. RENDER TABEL SISWA
  // =========================================

  function renderStudents(students) {
    if (!students.length) {
      studentTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="text-center py-4">
            <i class="bi bi-people fs-3 d-block mb-2 text-secondary"></i>
            Belum ada data siswa yang ditemukan.
          </td>
        </tr>
      `;

      studentInfo.textContent = "Tidak ada data siswa yang ditampilkan.";
      return;
    }

    studentTableBody.innerHTML = students
      .map((student, index) => {
        const name = escapeHTML(student.full_name || "Tanpa Nama");
        const email = escapeHTML(student.email || "Tidak tersedia");
        const date = formatDate(student.created_at);

        const status = student.email
          ? `<span class="badge bg-success">Terdaftar</span>`
          : `<span class="badge bg-secondary">Email tidak tersedia</span>`;

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${name}</td>
            <td>${email}</td>
            <td>${date}</td>
            <td>${status}</td>
          </tr>
        `;
      })
      .join("");

    studentInfo.textContent = `Menampilkan ${students.length} dari ${allStudents.length} siswa.`;
  }

  // =========================================
  // 10. AMBIL DATA SISWA
  // =========================================

  async function loadStudents() {
    if (isLoading) return;

    isLoading = true;

    clearAlert();
    renderLoading();

    if (refreshStudentsBtn) {
      refreshStudentsBtn.disabled = true;
      refreshStudentsBtn.innerHTML = `
        <span class="spinner-border spinner-border-sm"></span>
      `;
    }

    try {
      const { data, error } = await supabaseClient
        .from("profiles")
        .select("id, full_name, email, created_at")
        .eq("role", "student")
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      allStudents = data || [];

      updateStudentStatistics();

      applyStudentSearch();

      console.log("Data siswa berhasil dimuat:", allStudents.length);
    } catch (error) {
      console.error("Gagal mengambil data siswa:", error);

      renderError(error.message || "Kesalahan tidak diketahui.");

      showAlert(
        "Gagal mengambil data siswa. Periksa koneksi atau izin akses tabel profiles.",
        "danger",
      );
    } finally {
      isLoading = false;

      if (refreshStudentsBtn) {
        refreshStudentsBtn.disabled = false;
        refreshStudentsBtn.innerHTML = `
          <i class="bi bi-arrow-clockwise"></i>
        `;
      }
    }
  }

  // =========================================
  // 11. PENCARIAN SISWA
  // =========================================

  function applyStudentSearch() {
    const keyword = searchStudentInput.value.toLowerCase().trim();

    const filteredStudents = allStudents.filter((student) => {
      const name = String(student.full_name || "").toLowerCase();
      const email = String(student.email || "").toLowerCase();

      return name.includes(keyword) || email.includes(keyword);
    });

    renderStudents(filteredStudents);
  }

  searchStudentInput?.addEventListener("input", () => {
    applyStudentSearch();
  });

  // =========================================
  // 12. REFRESH DATA
  // =========================================

  refreshStudentsBtn?.addEventListener("click", () => {
    loadStudents();
  });

  // =========================================
  // 13. INISIALISASI HALAMAN
  // =========================================

  async function initializeStudentsPage() {
    if (typeof supabaseClient === "undefined") {
      renderError("Koneksi Supabase belum tersedia. Periksa supabase.js.");
      return;
    }

    const isAdmin = await checkAdminAccess();

    if (!isAdmin) return;

    await loadStudents();
  }

  initializeStudentsPage();
});
