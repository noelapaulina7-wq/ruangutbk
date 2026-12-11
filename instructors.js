document.addEventListener("DOMContentLoaded", () => {
  // =========================================
  // ELEMENT HTML
  // =========================================

  const instructorGrid = document.getElementById("instructorGrid");
  const instructorCount = document.getElementById("instructorCount");
  const searchInput = document.getElementById("searchInstructor");
  const searchResultInfo = document.getElementById("searchResultInfo");
  const alertContainer = document.getElementById("alertContainer");

  const instructorModalElement = document.getElementById("instructorModal");
  const deleteModalElement = document.getElementById("deleteInstructorModal");

  const instructorForm = document.getElementById("instructorForm");
  const addInstructorBtn = document.getElementById("addInstructorBtn");
  const saveInstructorBtn = document.getElementById("saveInstructorBtn");
  const confirmDeleteBtn = document.getElementById(
    "confirmDeleteInstructorBtn",
  );

  // Pastikan elemen utama tersedia
  if (!instructorGrid) {
    console.error("Elemen instructorGrid tidak ditemukan.");
    return;
  }

  // =========================================
  // SUPABASE CHECK
  // =========================================

  if (typeof supabaseClient === "undefined") {
    showPageError(
      "Koneksi Supabase tidak ditemukan. Periksa pemanggilan supabase.js.",
    );
    return;
  }

  if (typeof bootstrap === "undefined") {
    showPageError("Bootstrap belum berhasil dimuat.");
    return;
  }

  const instructorModal = new bootstrap.Modal(instructorModalElement);
  const deleteModal = new bootstrap.Modal(deleteModalElement);

  let instructors = [];
  let editingId = null;
  let deletingId = null;

  // =========================================
  // ESCAPE HTML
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
  // ALERT
  // =========================================

  function showAlert(message, type = "success") {
    if (!alertContainer) return;

    alertContainer.innerHTML = `
      <div class="alert alert-${type} alert-dismissible fade show" role="alert">
        ${escapeHTML(message)}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
      </div>
    `;

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function showPageError(message) {
    instructorGrid.innerHTML = `
      <div class="text-center py-5">
        <i class="bi bi-exclamation-circle fs-1 text-danger"></i>
        <h5 class="mt-3">Data Pengajar Gagal Dimuat</h5>
        <p class="text-secondary">${escapeHTML(message)}</p>
        <button class="btn btn-primary" id="retryInstructorLoad">
          <i class="bi bi-arrow-clockwise me-2"></i>Coba Lagi
        </button>
      </div>
    `;

    document
      .getElementById("retryInstructorLoad")
      ?.addEventListener("click", loadInstructors);
  }

  // =========================================
  // LOADING
  // =========================================

  function renderLoading() {
    instructorGrid.innerHTML = `
      <div class="instructor-loading text-center">
        <div class="spinner-border text-primary" role="status"></div>
        <p>Memuat data pengajar...</p>
      </div>
    `;
  }

  // =========================================
  // FORMAT FOTO
  // =========================================

  function getPhotoURL(value) {
    if (!value) return "";

    try {
      const url = new URL(value);

      if (!["http:", "https:"].includes(url.protocol)) {
        return "";
      }

      return url.href;
    } catch {
      return "";
    }
  }

  // =========================================
  // RENDER KARTU PENGAJAR
  // =========================================

  function renderInstructor(instructor) {
    const photoURL = getPhotoURL(instructor.photo_url);

    const photo = photoURL
      ? `
        <img
          src="${escapeHTML(photoURL)}"
          alt="Foto ${escapeHTML(instructor.name)}"
          class="instructor-photo"
          loading="lazy"
          onerror="this.outerHTML='<div class=&quot;instructor-photo-placeholder&quot;><i class=&quot;bi bi-person-circle&quot;></i></div>'"
        >
      `
      : `
        <div class="instructor-photo-placeholder">
          <i class="bi bi-person-circle"></i>
        </div>
      `;

    const education = [
      instructor.degree,
      instructor.major,
      instructor.university,
    ]
      .filter(Boolean)
      .map(escapeHTML)
      .join(" • ");

    return `
      <div class="instructor-card">

        <div class="instructor-card-photo">
          ${photo}
        </div>

        <div class="instructor-card-body">

          <h5>${escapeHTML(instructor.name)}</h5>

          ${
            instructor.subject
              ? `<span class="instructor-subject">${escapeHTML(instructor.subject)}</span>`
              : ""
          }

          ${
            education
              ? `
                <p>
                  <i class="bi bi-mortarboard me-2"></i>
                  ${education}
                </p>
              `
              : ""
          }

          <p>
            <i class="bi bi-award me-2"></i>
            Pengalaman ${Number(instructor.experience) || 0} tahun
          </p>

          ${
            instructor.description
              ? `<p>${escapeHTML(instructor.description)}</p>`
              : ""
          }

        </div>

        <div class="instructor-card-actions">
          <button
            type="button"
            class="btn btn-sm btn-outline-primary"
            data-action="edit"
            data-id="${escapeHTML(instructor.id)}"
          >
            <i class="bi bi-pencil-square me-1"></i>Edit
          </button>

          <button
            type="button"
            class="btn btn-sm btn-outline-danger"
            data-action="delete"
            data-id="${escapeHTML(instructor.id)}"
          >
            <i class="bi bi-trash me-1"></i>Hapus
          </button>
        </div>

      </div>
    `;
  }

  // =========================================
  // RENDER DAFTAR
  // =========================================

  function renderInstructors(data) {
    instructorCount.textContent = instructors.length;

    if (!data.length) {
      instructorGrid.innerHTML = `
        <div class="text-center py-5">
          <i class="bi bi-people fs-1 text-secondary"></i>
          <h5 class="mt-3">Belum Ada Pengajar</h5>
          <p class="text-secondary">
            Belum ada data pengajar yang sesuai.
          </p>
        </div>
      `;

      searchResultInfo.textContent = "Tidak ada pengajar ditemukan";
      return;
    }

    instructorGrid.innerHTML = data.map(renderInstructor).join("");

    searchResultInfo.textContent = `Menampilkan ${data.length} dari ${instructors.length} pengajar`;
  }

  // =========================================
  // AMBIL DATA
  // =========================================

  async function loadInstructors() {
    renderLoading();

    try {
      const { data, error } = await supabaseClient
        .from("instructors")
        .select(
          `
          id,
          name,
          email,
          photo_url,
          university,
          major,
          degree,
          subject,
          experience,
          description,
          created_at
        `,
        )
        .order("created_at", { ascending: true });

      if (error) throw error;

      instructors = data || [];

      renderInstructors(instructors);

      console.log("Data pengajar berhasil dimuat:", instructors.length);
    } catch (error) {
      console.error("Gagal memuat data pengajar:", error);

      showPageError(
        error.message || "Terjadi kesalahan saat mengambil data pengajar.",
      );
    }
  }

  // =========================================
  // PENCARIAN
  // =========================================

  searchInput?.addEventListener("input", () => {
    const keyword = searchInput.value.toLowerCase().trim();

    const filtered = instructors.filter((item) => {
      return [item.name, item.university, item.subject, item.major].some(
        (value) =>
          String(value || "")
            .toLowerCase()
            .includes(keyword),
      );
    });

    renderInstructors(filtered);
  });

  // =========================================
  // RESET FORM
  // =========================================

  function resetForm() {
    instructorForm.reset();

    document.getElementById("instructorId").value = "";
    document.getElementById("instructorExperience").value = 0;

    editingId = null;
    document.getElementById("instructorModalTitle").textContent =
      "Tambah Pengajar";

    saveInstructorBtn.textContent = "Simpan Pengajar";
  }

  // =========================================
  // TAMBAH PENGAJAR
  // =========================================

  addInstructorBtn?.addEventListener("click", () => {
    resetForm();
    instructorModal.show();
  });

  // =========================================
  // EDIT PENGAJAR
  // =========================================

  instructorGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const instructor = instructors.find((item) => item.id === id);
    if (!instructor) return;

    if (action === "edit") {
      editingId = id;

      document.getElementById("instructorId").value = id;
      document.getElementById("instructorName").value = instructor.name || "";
      document.getElementById("instructorEmail").value = instructor.email || "";
      document.getElementById("instructorPhoto").value =
        instructor.photo_url || "";
      document.getElementById("instructorUniversity").value =
        instructor.university || "";
      document.getElementById("instructorMajor").value = instructor.major || "";
      document.getElementById("instructorDegree").value =
        instructor.degree || "";
      document.getElementById("instructorSubject").value =
        instructor.subject || "";
      document.getElementById("instructorExperience").value =
        instructor.experience ?? 0;
      document.getElementById("instructorDescription").value =
        instructor.description || "";

      document.getElementById("instructorModalTitle").textContent =
        "Edit Pengajar";

      saveInstructorBtn.textContent = "Simpan Perubahan";

      instructorModal.show();
    }

    if (action === "delete") {
      deletingId = id;
      deleteModal.show();
    }
  });

  // =========================================
  // SIMPAN DATA
  // =========================================

  instructorForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const experience = Number(
      document.getElementById("instructorExperience").value,
    );

    if (!Number.isInteger(experience) || experience < 0 || experience > 60) {
      showAlert(
        "Pengalaman mengajar harus berupa angka 0 sampai 60.",
        "warning",
      );
      return;
    }

    const payload = {
      name: document.getElementById("instructorName").value.trim(),
      email: document.getElementById("instructorEmail").value.trim() || null,
      photo_url:
        document.getElementById("instructorPhoto").value.trim() || null,
      university:
        document.getElementById("instructorUniversity").value.trim() || null,
      major: document.getElementById("instructorMajor").value.trim() || null,
      degree: document.getElementById("instructorDegree").value || null,
      subject: document.getElementById("instructorSubject").value || null,
      experience,
      description:
        document.getElementById("instructorDescription").value.trim() || null,
    };

    saveInstructorBtn.disabled = true;
    saveInstructorBtn.textContent = "Menyimpan...";

    try {
      let result;

      if (editingId) {
        result = await supabaseClient
          .from("instructors")
          .update(payload)
          .eq("id", editingId);
      } else {
        result = await supabaseClient.from("instructors").insert([payload]);
      }

      if (result.error) throw result.error;

      instructorModal.hide();
      resetForm();

      showAlert(
        editingId
          ? "Data pengajar berhasil diperbarui."
          : "Pengajar berhasil ditambahkan.",
      );

      await loadInstructors();
    } catch (error) {
      console.error("Gagal menyimpan pengajar:", error);
      showAlert(error.message || "Gagal menyimpan data pengajar.", "danger");
    } finally {
      saveInstructorBtn.disabled = false;
      saveInstructorBtn.textContent = editingId
        ? "Simpan Perubahan"
        : "Simpan Pengajar";
    }
  });

  // =========================================
  // HAPUS PENGAJAR
  // =========================================

  confirmDeleteBtn?.addEventListener("click", async () => {
    if (!deletingId) return;

    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = "Menghapus...";

    try {
      const { data: linkedCourses, error: checkError } = await supabaseClient
        .from("courses")
        .select("id")
        .eq("instructor_id", deletingId)
        .limit(1);

      if (checkError) throw checkError;

      if (linkedCourses && linkedCourses.length > 0) {
        throw new Error(
          "Pengajar masih digunakan oleh materi. Ubah pengajar materi terlebih dahulu.",
        );
      }

      const { error } = await supabaseClient
        .from("instructors")
        .delete()
        .eq("id", deletingId);

      if (error) throw error;

      deleteModal.hide();
      deletingId = null;

      showAlert("Pengajar berhasil dihapus.");

      await loadInstructors();
    } catch (error) {
      console.error("Gagal menghapus pengajar:", error);
      showAlert(error.message || "Gagal menghapus pengajar.", "danger");
    } finally {
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = "Ya, Hapus";
    }
  });

  // =========================================
  // MULAI
  // =========================================

  loadInstructors();
});
