// ==========================================
// RUANGUTBK - KELOLA MATERI
// HANYA MENAMPILKAN MATERI AKTIF
// ==========================================

// ==========================================
// ELEMEN HTML
// ==========================================

const courseTableBody = document.getElementById("courseTableBody");
const courseCount = document.getElementById("courseCount");
const courseForm = document.getElementById("courseForm");

const courseModalElement = document.getElementById("courseModal");
const deleteModalElement = document.getElementById("deleteModal");

const courseModal = bootstrap.Modal.getOrCreateInstance(courseModalElement);
const deleteModal = bootstrap.Modal.getOrCreateInstance(deleteModalElement);

const searchCourse = document.getElementById("searchCourse");
const filterCategory = document.getElementById("filterCategory");

// ==========================================
// DATA
// ==========================================

let courses = [];
let instructors = [];

// ==========================================
// DAFTAR SUBTES UTBK
// ==========================================

const utbkSubjects = [
  "Penalaran Umum",
  "Pengetahuan dan Pemahaman Umum",
  "Pemahaman Bacaan dan Menulis",
  "Pengetahuan Kuantitatif",
  "Literasi Bahasa Indonesia",
  "Literasi Bahasa Inggris",
  "Penalaran Matematika",
];

// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (character) {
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

// ==========================================
// ALERT
// ==========================================

function showAlert(message, type = "success") {
  const container = document.getElementById("alertContainer");

  container.innerHTML = "";

  const alert = document.createElement("div");

  alert.className = `alert alert-${type} alert-dismissible fade show`;
  alert.setAttribute("role", "alert");

  const messageText = document.createElement("span");
  messageText.textContent = message;

  const closeButton = document.createElement("button");

  closeButton.type = "button";
  closeButton.className = "btn-close";
  closeButton.setAttribute("data-bs-dismiss", "alert");
  closeButton.setAttribute("aria-label", "Tutup");

  alert.append(messageText, closeButton);
  container.appendChild(alert);

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

// ==========================================
// VALIDASI LINK YOUTUBE
// ==========================================

function getYouTubeVideoId(url) {
  if (!url) return null;

  try {
    const parsedUrl = new URL(url);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return null;
    }

    const hostname = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");

    let videoId = null;

    if (hostname === "youtu.be") {
      videoId = parsedUrl.pathname.split("/")[1];
    } else if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      if (parsedUrl.pathname === "/watch") {
        videoId = parsedUrl.searchParams.get("v");
      } else if (
        parsedUrl.pathname.startsWith("/embed/") ||
        parsedUrl.pathname.startsWith("/shorts/") ||
        parsedUrl.pathname.startsWith("/live/")
      ) {
        videoId = parsedUrl.pathname.split("/")[2];
      }
    }

    if (videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return videoId;
    }

    return null;
  } catch (error) {
    return null;
  }
}

// ==========================================
// MENGAMBIL NAMA PENGAJAR
// ==========================================

function getInstructorName(course) {
  const instructor = course.instructors;

  if (Array.isArray(instructor)) {
    return instructor[0]?.name || "Belum ditentukan";
  }

  return instructor?.name || "Belum ditentukan";
}

// ==========================================
// 1. MENGAMBIL DATA PENGAJAR
// ==========================================

async function loadInstructors() {
  const instructorSelect = document.getElementById("courseInstructor");

  instructorSelect.innerHTML = `
        <option value="">Memuat data pengajar...</option>
    `;

  const { data, error } = await supabaseClient
    .from("instructors")
    .select("id, name")
    .order("name", {
      ascending: true,
    });

  if (error) {
    console.error("Gagal mengambil data pengajar:", error);

    instructorSelect.innerHTML = `
            <option value="">Gagal memuat pengajar</option>
        `;

    showAlert("Data pengajar gagal dimuat.", "danger");

    return false;
  }

  instructors = data || [];

  if (instructors.length === 0) {
    instructorSelect.innerHTML = `
            <option value="">Belum ada data pengajar</option>
        `;

    return false;
  }

  instructorSelect.innerHTML = `
        <option value="">Pilih pengajar</option>

        ${instructors
          .map(
            (instructor) => `
            <option value="${escapeHTML(instructor.id)}">
                ${escapeHTML(instructor.name)}
            </option>
        `,
          )
          .join("")}
    `;

  return true;
}

// ==========================================
// 2. MENGAMBIL MATERI AKTIF
// ==========================================

async function loadCourses() {
  courseTableBody.innerHTML = `
        <tr>
            <td colspan="6" class="text-center py-4">
                <div class="spinner-border spinner-border-sm text-primary"></div>
                <span class="ms-2">Memuat data materi...</span>
            </td>
        </tr>
    `;

  const { data, error } = await supabaseClient
    .from("courses")
    .select(
      `
            id,
            title,
            description,
            category,
            topic,
            video_url,
            summary,
            thumbnail_url,
            instructor_id,
            is_active,
            created_at,
            instructors(name)
        `,
    )
    .eq("is_active", true)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error("Gagal mengambil data materi:", error);

    courseTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger py-4">
                    Gagal mengambil data materi.
                    <br>
                    <small>${escapeHTML(error.message)}</small>
                </td>
            </tr>
        `;

    courseCount.textContent = "Gagal memuat";

    return;
  }

  courses = data || [];

  renderCourses();
}

// ==========================================
// 3. MENAMPILKAN MATERI
// ==========================================

function renderCourses() {
  const keyword = searchCourse.value.trim().toLowerCase();

  const selectedCategory = filterCategory.value;

  const filteredCourses = courses.filter((course) => {
    const title = (course.title || "").toLowerCase();

    const topic = (course.topic || "").toLowerCase();

    const category = course.category || "";

    const matchesSearch = title.includes(keyword) || topic.includes(keyword);

    const matchesCategory = !selectedCategory || category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  courseCount.textContent = `${courses.length} Materi`;

  if (filteredCourses.length === 0) {
    courseTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    ${
                      courses.length === 0
                        ? "Belum ada materi yang dipublikasikan."
                        : "Materi yang kamu cari tidak ditemukan."
                    }
                </td>
            </tr>
        `;

    return;
  }

  courseTableBody.innerHTML = filteredCourses
    .map((course, index) => {
      const instructorName = getInstructorName(course);

      const videoId = getYouTubeVideoId(course.video_url);

      const videoButton = videoId
        ? `
                <a
                    href="${escapeHTML(course.video_url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="btn btn-sm btn-outline-danger"
                    title="Lihat video YouTube"
                >
                    <i class="bi bi-youtube"></i>
                    Lihat
                </a>
            `
        : `
                <span class="text-muted small">
                    Belum ada video
                </span>
            `;

      return `
            <tr>

                <td>${index + 1}</td>

                <td>
                    <div class="fw-semibold">
                        ${escapeHTML(course.title)}
                    </div>

                    <small class="text-muted">
                        ${escapeHTML(course.topic || "Belum ada subbab")}
                    </small>
                </td>

                <td>
                    <small>
                        ${escapeHTML(course.category || "-")}
                    </small>
                </td>

                <td>
                    ${escapeHTML(instructorName)}
                </td>

                <td>
                    ${videoButton}
                </td>

                <td>

                    <div class="d-flex gap-2">

                        <button
                            type="button"
                            class="btn btn-sm btn-outline-primary"
                            data-action="edit"
                            data-id="${escapeHTML(course.id)}"
                            title="Edit materi"
                        >
                            <i class="bi bi-pencil-square"></i>
                        </button>

                        <button
                            type="button"
                            class="btn btn-sm btn-outline-danger"
                            data-action="delete"
                            data-id="${escapeHTML(course.id)}"
                            title="Hapus materi"
                        >
                            <i class="bi bi-trash"></i>
                        </button>

                    </div>

                </td>

            </tr>
        `;
    })
    .join("");
}

// ==========================================
// 4. MENGAMBIL DATA FORM
// ==========================================

function getCourseFormData() {
  return {
    title: document.getElementById("courseTitle").value.trim(),

    category: document.getElementById("courseCategory").value,

    topic: document.getElementById("courseTopic").value.trim(),

    description: document.getElementById("courseDescription").value.trim(),

    summary: document.getElementById("courseSummary").value.trim(),

    video_url: document.getElementById("courseVideo").value.trim(),

    thumbnail_url:
      document.getElementById("courseThumbnail").value.trim() || null,

    instructor_id: document.getElementById("courseInstructor").value,

    is_active: document.getElementById("courseActive").checked,
  };
}

// ==========================================
// 5. VALIDASI DATA
// ==========================================

function validateCourseData(courseData) {
  if (!courseData.title) {
    showAlert("Judul materi wajib diisi.", "warning");

    return false;
  }

  if (!utbkSubjects.includes(courseData.category)) {
    showAlert("Silakan pilih subtes UTBK.", "warning");

    return false;
  }

  if (!courseData.instructor_id) {
    showAlert("Silakan pilih pengajar.", "warning");

    return false;
  }

  if (!courseData.video_url) {
    showAlert("Link video YouTube wajib diisi.", "warning");

    return false;
  }

  if (!getYouTubeVideoId(courseData.video_url)) {
    showAlert("Link YouTube tidak valid.", "warning");

    return false;
  }

  if (courseData.thumbnail_url) {
    try {
      const thumbnailUrl = new URL(courseData.thumbnail_url);

      if (!["http:", "https:"].includes(thumbnailUrl.protocol)) {
        throw new Error("URL tidak valid");
      }
    } catch (error) {
      showAlert("Link thumbnail tidak valid.", "warning");

      return false;
    }
  }

  return true;
}

// ==========================================
// 6. TAMBAH MATERI
// ==========================================

async function addCourse(courseData) {
  const { error } = await supabaseClient.from("courses").insert([courseData]);

  if (error) {
    console.error("Gagal menambahkan materi:", error);

    showAlert("Materi gagal ditambahkan: " + error.message, "danger");

    return false;
  }

  courseModal.hide();

  courseForm.reset();

  showAlert(
    courseData.is_active
      ? "Materi berhasil ditambahkan dan dipublikasikan."
      : "Materi tersimpan sebagai draft dan tidak ditampilkan dalam daftar aktif.",
  );

  await loadCourses();

  return true;
}

// ==========================================
// 7. EDIT MATERI
// ==========================================

async function updateCourse(courseId, courseData) {
  const { error } = await supabaseClient
    .from("courses")
    .update(courseData)
    .eq("id", courseId);

  if (error) {
    console.error("Gagal memperbarui materi:", error);

    showAlert("Materi gagal diperbarui: " + error.message, "danger");

    return false;
  }

  courseModal.hide();

  courseForm.reset();

  showAlert(
    courseData.is_active
      ? "Materi berhasil diperbarui."
      : "Materi dinonaktifkan dan tidak lagi ditampilkan dalam daftar.",
  );

  await loadCourses();

  return true;
}

// ==========================================
// 8. MEMBUKA FORM EDIT
// ==========================================

function editCourse(courseId) {
  const course = courses.find((item) => item.id === courseId);

  if (!course) {
    showAlert("Data materi tidak ditemukan.", "danger");

    return;
  }

  document.getElementById("courseId").value = course.id;

  document.getElementById("courseTitle").value = course.title || "";

  document.getElementById("courseCategory").value = course.category || "";

  document.getElementById("courseTopic").value = course.topic || "";

  document.getElementById("courseDescription").value = course.description || "";

  document.getElementById("courseSummary").value = course.summary || "";

  document.getElementById("courseVideo").value = course.video_url || "";

  document.getElementById("courseThumbnail").value = course.thumbnail_url || "";

  document.getElementById("courseInstructor").value =
    course.instructor_id || "";

  document.getElementById("courseActive").checked = true;

  document.getElementById("modalTitle").textContent = "Edit Materi";

  document.getElementById("saveCourseBtn").innerHTML = `
        <i class="bi bi-save me-1"></i>
        Simpan Perubahan
    `;

  courseModal.show();
}

// ==========================================
// 9. MODAL HAPUS
// ==========================================

function openDeleteModal(courseId) {
  document.getElementById("deleteCourseId").value = courseId;

  deleteModal.show();
}

// ==========================================
// 10. HAPUS MATERI
// ==========================================

async function deleteCourse(courseId) {
  const { error } = await supabaseClient
    .from("courses")
    .delete()
    .eq("id", courseId);

  if (error) {
    console.error("Gagal menghapus materi:", error);

    showAlert("Materi gagal dihapus: " + error.message, "danger");

    return false;
  }

  deleteModal.hide();

  showAlert("Materi berhasil dihapus.");

  await loadCourses();

  return true;
}

// ==========================================
// 11. SUBMIT FORM
// ==========================================

courseForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const courseId = document.getElementById("courseId").value;

  const courseData = getCourseFormData();

  if (!validateCourseData(courseData)) {
    return;
  }

  const saveButton = document.getElementById("saveCourseBtn");

  saveButton.disabled = true;

  saveButton.innerHTML = `
        <span class="spinner-border spinner-border-sm me-1"></span>
        Menyimpan...
    `;

  try {
    if (courseId) {
      await updateCourse(courseId, courseData);
    } else {
      await addCourse(courseData);
    }
  } catch (error) {
    console.error("Terjadi kesalahan:", error);

    showAlert("Terjadi kesalahan saat menyimpan materi.", "danger");
  } finally {
    saveButton.disabled = false;

    saveButton.innerHTML = `
            <i class="bi bi-save me-1"></i>
            ${courseId ? "Simpan Perubahan" : "Simpan Materi"}
        `;
  }
});

// ==========================================
// 12. TOMBOL TAMBAH MATERI
// ==========================================

document.getElementById("addCourseBtn").addEventListener("click", function () {
  courseForm.reset();

  document.getElementById("courseId").value = "";

  document.getElementById("courseActive").checked = true;

  document.getElementById("modalTitle").textContent = "Tambah Materi";

  document.getElementById("saveCourseBtn").innerHTML = `
        <i class="bi bi-save me-1"></i>
        Simpan Materi
    `;
});

// ==========================================
// 13. EVENT EDIT DAN HAPUS
// ==========================================

courseTableBody.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const courseId = button.dataset.id;

  const action = button.dataset.action;

  if (action === "edit") {
    editCourse(courseId);
  }

  if (action === "delete") {
    openDeleteModal(courseId);
  }
});

// ==========================================
// 14. KONFIRMASI HAPUS
// ==========================================

document
  .getElementById("confirmDeleteBtn")
  .addEventListener("click", async function () {
    const courseId = document.getElementById("deleteCourseId").value;

    if (!courseId) return;

    this.disabled = true;

    this.textContent = "Menghapus...";

    try {
      await deleteCourse(courseId);
    } catch (error) {
      console.error("Gagal menghapus materi:", error);

      showAlert("Terjadi kesalahan saat menghapus materi.", "danger");
    } finally {
      this.disabled = false;

      this.textContent = "Hapus";
    }
  });

// ==========================================
// 15. PENCARIAN DAN FILTER
// ==========================================

searchCourse.addEventListener("input", renderCourses);

filterCategory.addEventListener("change", renderCourses);

// ==========================================
// 16. INISIALISASI HALAMAN
// ==========================================

async function initializePage() {
  try {
    await loadInstructors();

    await loadCourses();

    console.log("Halaman Kelola Materi berhasil dimuat.");
  } catch (error) {
    console.error("Gagal memuat halaman:", error);

    showAlert("Halaman gagal dimuat. Periksa koneksi Supabase.", "danger");
  }
}

initializePage();
