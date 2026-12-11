document.addEventListener("DOMContentLoaded", () => {
  // =========================================
  // ELEMEN HTML
  // =========================================

  const tryoutCount = document.getElementById("tryoutCount");
  const tryoutTableBody = document.getElementById("tryoutTableBody");
  const alertContainer = document.getElementById("alertContainer");

  const addTryoutBtn = document.getElementById("addTryoutBtn");
  const refreshTryoutBtn = document.getElementById("refreshTryout");
  const searchTryout = document.getElementById("searchTryout");

  const tryoutModalElement = document.getElementById("tryoutModal");
  const tryoutForm = document.getElementById("tryoutForm");

  const tryoutId = document.getElementById("tryoutId");
  const tryoutTitle = document.getElementById("tryoutTitle");
  const tryoutSubject = document.getElementById("tryoutSubject");
  const tryoutDuration = document.getElementById("tryoutDuration");
  const tryoutTotalQuestions = document.getElementById("tryoutTotalQuestions");
  const tryoutActive = document.getElementById("tryoutActive");
  const tryoutModalTitle = document.getElementById("tryoutModalTitle");
  const saveTryoutBtn = document.getElementById("saveTryoutBtn");

  const questionsModalElement = document.getElementById("questionsModal");
  const questionsPackageName = document.getElementById("questionsPackageName");
  const questionList = document.getElementById("questionList");
  const searchQuestion = document.getElementById("searchQuestion");
  const filterQuestionSubject = document.getElementById(
    "filterQuestionSubject",
  );
  const selectedQuestionCount = document.getElementById(
    "selectedQuestionCount",
  );
  const targetQuestionCount = document.getElementById("targetQuestionCount");
  const saveQuestionsBtn = document.getElementById("saveQuestionsBtn");
  const addQuestionBtn = document.getElementById("addQuestionBtn");

  const questionModalElement = document.getElementById("questionModal");
  const questionForm = document.getElementById("questionForm");
  const questionId = document.getElementById("questionId");
  const questionTitle = document.getElementById("questionTitle");
  const questionSubject = document.getElementById("questionSubject");
  const questionDifficulty = document.getElementById("questionDifficulty");
  const questionText = document.getElementById("questionText");
  const questionExplanation = document.getElementById("questionExplanation");
  const questionModalTitle = document.getElementById("questionModalTitle");
  const saveQuestionBtn = document.getElementById("saveQuestionBtn");

  const deleteModalElement = document.getElementById("deleteTryoutModal");
  const confirmDeleteTryoutBtn = document.getElementById(
    "confirmDeleteTryoutBtn",
  );

  // =========================================
  // VALIDASI ELEMEN DAN MODAL
  // =========================================

  const requiredElements = {
    tryoutCount,
    tryoutTableBody,
    alertContainer,
    addTryoutBtn,
    refreshTryoutBtn,
    searchTryout,
    tryoutModalElement,
    tryoutForm,
    tryoutId,
    tryoutTitle,
    tryoutSubject,
    tryoutDuration,
    tryoutTotalQuestions,
    tryoutActive,
    tryoutModalTitle,
    saveTryoutBtn,
    questionsModalElement,
    questionsPackageName,
    questionList,
    searchQuestion,
    filterQuestionSubject,
    selectedQuestionCount,
    targetQuestionCount,
    saveQuestionsBtn,
    addQuestionBtn,
    questionModalElement,
    questionForm,
    questionId,
    questionTitle,
    questionSubject,
    questionDifficulty,
    questionText,
    questionExplanation,
    questionModalTitle,
    saveQuestionBtn,
    deleteModalElement,
    confirmDeleteTryoutBtn,
  };

  const missingElements = Object.entries(requiredElements)
    .filter(([, element]) => !element)
    .map(([name]) => name);

  if (missingElements.length > 0) {
    console.error("Elemen HTML tidak ditemukan:", missingElements);
    if (alertContainer) {
      alertContainer.innerHTML = `
        <div class="alert alert-danger">
          Elemen halaman tidak lengkap. Periksa HTML:
          ${missingElements.join(", ")}
        </div>
      `;
    }
    return;
  }

  if (typeof bootstrap === "undefined") {
    console.error("Bootstrap belum dimuat.");
    return;
  }

  const tryoutModal = new bootstrap.Modal(tryoutModalElement);
  const questionsModal = new bootstrap.Modal(questionsModalElement);
  const questionModal = new bootstrap.Modal(questionModalElement);
  const deleteModal = new bootstrap.Modal(deleteModalElement);

  // =========================================
  // STATE
  // =========================================

  let tryoutPackages = [];
  let questionBank = [];
  let selectedQuestionIds = new Set();
  let currentPackage = null;
  let packageToDelete = null;
  let isLoading = false;
  let editingQuestionId = null;

  // =========================================
  // PENGAMAN
  // =========================================

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      };

      return entities[char];
    });
  }

  function showAlert(message, type = "success") {
    alertContainer.innerHTML = `
      <div class="alert alert-${type} alert-dismissible fade show" role="alert">
        ${escapeHTML(message)}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
      </div>
    `;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showTableMessage(message, icon = "bi-inbox") {
    tryoutTableBody.innerHTML = `
      <tr>
        <td colspan="7">
          <div class="tryout-empty">
            <i class="bi ${icon}" style="font-size: 30px;"></i>
            <p>${escapeHTML(message)}</p>
          </div>
        </td>
      </tr>
    `;
  }

  function formatError(error) {
    return error?.message || "Terjadi kesalahan yang tidak diketahui.";
  }

  function resetButton(button, text) {
    button.disabled = false;
    button.textContent = text;
  }

  // =========================================
  // CEK AKSES ADMIN
  // =========================================

  async function checkAdminAccess() {
    if (typeof supabaseClient === "undefined") {
      showAlert(
        "Koneksi Supabase tidak ditemukan. Periksa file supabase.js.",
        "danger",
      );
      return false;
    }

    const { data: userData, error: userError } =
      await supabaseClient.auth.getUser();

    if (userError || !userData?.user) {
      window.location.href = "login.html";
      return false;
    }

    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();

    if (profileError) {
      showAlert(
        "Gagal memeriksa hak akses: " + formatError(profileError),
        "danger",
      );
      return false;
    }

    if (profile?.role !== "admin") {
      window.location.href = "student-dashboard.html";
      return false;
    }

    return true;
  }

  // =========================================
  // MEMUAT PAKET TRYOUT
  // =========================================

  async function loadTryoutPackages() {
    if (isLoading) return;

    isLoading = true;

    refreshTryoutBtn.disabled = true;
    refreshTryoutBtn.innerHTML = `
      <span class="spinner-border spinner-border-sm me-1"></span>
      Memuat...
    `;

    showTableMessage("Memuat paket tryout...", "bi-arrow-repeat");

    try {
      const { data, error } = await supabaseClient
        .from("test_sessions")
        .select(
          `
          id,
          title,
          test_type,
          subject,
          duration_minutes,
          total_questions,
          is_active,
          created_at
        `,
        )
        .eq("test_type", "tryout")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const packages = data || [];
      const packageIds = packages.map((item) => item.id);
      const questionCounts = {};

      if (packageIds.length > 0) {
        const { data: links, error: linkError } = await supabaseClient
          .from("test_session_tryout_questions")
          .select("session_id, question_id")
          .in("session_id", packageIds);

        if (linkError) throw linkError;

        (links || []).forEach((item) => {
          questionCounts[item.session_id] =
            (questionCounts[item.session_id] || 0) + 1;
        });
      }

      tryoutPackages = packages.map((item) => ({
        ...item,
        linked_questions: questionCounts[item.id] || 0,
      }));

      renderTryoutPackages();
    } catch (error) {
      showTableMessage(
        "Gagal memuat paket: " + formatError(error),
        "bi-exclamation-circle",
      );
      showAlert(
        "Gagal mengambil data paket tryout: " + formatError(error),
        "danger",
      );
    } finally {
      isLoading = false;
      resetRefreshButton();
    }
  }

  function resetRefreshButton() {
    refreshTryoutBtn.disabled = false;
    refreshTryoutBtn.innerHTML = `
      <i class="bi bi-arrow-clockwise me-1"></i>
      Muat Ulang
    `;
  }

  // =========================================
  // MENAMPILKAN PAKET
  // =========================================

  function renderTryoutPackages() {
    const keyword = searchTryout.value.trim().toLowerCase();

    const filteredPackages = tryoutPackages.filter(
      (item) =>
        String(item.title || "")
          .toLowerCase()
          .includes(keyword) ||
        String(item.subject || "")
          .toLowerCase()
          .includes(keyword),
    );

    tryoutCount.textContent = tryoutPackages.length;

    if (filteredPackages.length === 0) {
      showTableMessage(
        keyword
          ? "Paket yang dicari tidak ditemukan."
          : "Belum ada paket tryout.",
        "bi-clipboard",
      );
      return;
    }

    tryoutTableBody.innerHTML = filteredPackages
      .map((item, index) => {
        const isActive = item.is_active === true;

        return `
        <tr>
          <td>${index + 1}</td>

          <td>
            <div class="package-title">${escapeHTML(item.title)}</div>
            <div class="package-subtitle">
              ${escapeHTML(item.subject || "UTBK-SNBT")}
            </div>
          </td>

          <td>${Number(item.duration_minutes || 0)} menit</td>

          <td>${Number(item.total_questions || 0)} soal</td>

          <td>
            <strong>${Number(item.linked_questions || 0)}</strong>
            <span class="text-secondary">
              / ${Number(item.total_questions || 0)}
            </span>
          </td>

          <td>
            <span class="package-status ${isActive ? "active" : "inactive"}">
              ${isActive ? "Aktif" : "Draft"}
            </span>
          </td>

          <td>
            <div class="package-actions">
              <button
                type="button"
                class="btn btn-primary btn-sm"
                data-action="questions"
                data-id="${escapeHTML(item.id)}"
                title="Kelola Soal"
              >
                <i class="bi bi-list-check me-1"></i>
                Kelola Soal
              </button>

              <button
                type="button"
                class="btn btn-outline-secondary btn-sm"
                data-action="edit"
                data-id="${escapeHTML(item.id)}"
                title="Edit Paket"
              >
                <i class="bi bi-pencil"></i>
              </button>

              <button
                type="button"
                class="btn btn-outline-danger btn-sm"
                data-action="delete"
                data-id="${escapeHTML(item.id)}"
                title="Hapus Paket"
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

  // =========================================
  // TAMBAH / EDIT PAKET
  // =========================================

  function openAddModal() {
    tryoutForm.reset();

    tryoutId.value = "";
    tryoutTitle.value = "";
    tryoutSubject.value = "UTBK-SNBT 2026";
    tryoutDuration.value = 195;
    tryoutTotalQuestions.value = 160;
    tryoutActive.checked = true;

    tryoutModalTitle.textContent = "Tambah Paket Tryout";
    saveTryoutBtn.textContent = "Simpan Paket";

    tryoutModal.show();
  }

  function openEditModal(packageId) {
    const item = tryoutPackages.find((pkg) => pkg.id === packageId);
    if (!item) return;

    tryoutId.value = item.id;
    tryoutTitle.value = item.title || "";
    tryoutSubject.value = item.subject || "";
    tryoutDuration.value = item.duration_minutes || 195;
    tryoutTotalQuestions.value = item.total_questions || 160;
    tryoutActive.checked = item.is_active === true;

    tryoutModalTitle.textContent = "Edit Paket Tryout";
    saveTryoutBtn.textContent = "Simpan Perubahan";

    tryoutModal.show();
  }

  tryoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = tryoutId.value;

    const payload = {
      title: tryoutTitle.value.trim(),
      test_type: "tryout",
      subject: tryoutSubject.value.trim(),
      duration_minutes: Number(tryoutDuration.value),
      total_questions: Number(tryoutTotalQuestions.value),
      is_active: tryoutActive.checked,
    };

    if (!payload.title || !payload.subject) {
      showAlert("Nama dan keterangan paket wajib diisi.", "warning");
      return;
    }

    if (
      !Number.isInteger(payload.duration_minutes) ||
      payload.duration_minutes < 1 ||
      !Number.isInteger(payload.total_questions) ||
      payload.total_questions < 1
    ) {
      showAlert("Durasi dan jumlah soal harus valid.", "warning");
      return;
    }

    saveTryoutBtn.disabled = true;
    saveTryoutBtn.textContent = "Menyimpan...";

    try {
      let result;

      if (id) {
        result = await supabaseClient
          .from("test_sessions")
          .update(payload)
          .eq("id", id)
          .eq("test_type", "tryout");
      } else {
        result = await supabaseClient.from("test_sessions").insert(payload);
      }

      if (result.error) throw result.error;

      tryoutModal.hide();

      showAlert(
        id
          ? "Paket tryout berhasil diperbarui."
          : "Paket tryout berhasil ditambahkan.",
      );

      await loadTryoutPackages();
    } catch (error) {
      showAlert("Gagal menyimpan paket: " + formatError(error), "danger");
    } finally {
      resetButton(saveTryoutBtn, id ? "Simpan Perubahan" : "Simpan Paket");
    }
  });

  // =========================================
  // MEMUAT BANK SOAL KHUSUS TRYOUT
  // =========================================

  async function loadQuestionBank() {
    questionList.innerHTML = `
      <div class="tryout-loading">
        <div class="spinner-border spinner-border-sm text-primary"></div>
        <p>Memuat bank soal tryout...</p>
      </div>
    `;

    try {
      const { data, error } = await supabaseClient
        .from("tryout_questions")
        .select("id, title, subject, question_text, difficulty")
        .order("subject", { ascending: true })
        .order("title", { ascending: true });

      if (error) throw error;

      questionBank = data || [];

      const subjects = [
        ...new Set(questionBank.map((item) => item.subject).filter(Boolean)),
      ].sort();

      filterQuestionSubject.innerHTML = `
        <option value="">Semua subtes</option>
        ${subjects
          .map(
            (subject) => `
          <option value="${escapeHTML(subject)}">
            ${escapeHTML(subject)}
          </option>
        `,
          )
          .join("")}
      `;

      return true;
    } catch (error) {
      questionList.innerHTML = `
        <div class="tryout-empty">
          <i class="bi bi-exclamation-circle" style="font-size: 30px;"></i>
          <p>Gagal memuat bank soal: ${escapeHTML(formatError(error))}</p>
        </div>
      `;

      return false;
    }
  }

  // =========================================
  // MEMBUKA KELOLA SOAL PAKET
  // =========================================

  async function openQuestionsModal(packageId) {
    const item = tryoutPackages.find((pkg) => pkg.id === packageId);
    if (!item) return;

    currentPackage = item;
    selectedQuestionIds = new Set();

    questionsPackageName.textContent = item.title;
    targetQuestionCount.textContent = item.total_questions || 0;
    selectedQuestionCount.textContent = "0";

    searchQuestion.value = "";
    filterQuestionSubject.value = "";

    questionList.innerHTML = `
      <div class="tryout-loading">
        <div class="spinner-border spinner-border-sm text-primary"></div>
        <p>Menyiapkan bank soal...</p>
      </div>
    `;

    questionsModal.show();

    try {
      const { data: links, error: linkError } = await supabaseClient
        .from("test_session_tryout_questions")
        .select("question_id")
        .eq("session_id", packageId);

      if (linkError) throw linkError;

      (links || []).forEach((item) => {
        selectedQuestionIds.add(item.question_id);
      });

      const loaded = await loadQuestionBank();

      if (!loaded) return;

      renderQuestionList();
      updateSelectedQuestionCount();
    } catch (error) {
      questionList.innerHTML = `
        <div class="alert alert-danger">
          Gagal membuka soal paket: ${escapeHTML(formatError(error))}
        </div>
      `;
    }
  }

  // =========================================
  // MENAMPILKAN SOAL
  // =========================================

  function renderQuestionList() {
    const keyword = searchQuestion.value.trim().toLowerCase();
    const selectedSubject = filterQuestionSubject.value;

    const filtered = questionBank.filter((item) => {
      const matchesKeyword =
        String(item.title || "")
          .toLowerCase()
          .includes(keyword) ||
        String(item.question_text || "")
          .toLowerCase()
          .includes(keyword) ||
        String(item.subject || "")
          .toLowerCase()
          .includes(keyword);

      const matchesSubject =
        !selectedSubject || item.subject === selectedSubject;

      return matchesKeyword && matchesSubject;
    });

    if (filtered.length === 0) {
      questionList.innerHTML = `
        <div class="tryout-empty">
          <i class="bi bi-search" style="font-size: 28px;"></i>
          <p>Belum ada soal. Klik tombol Tambah Soal untuk membuat soal baru.</p>
        </div>
      `;
      return;
    }

    questionList.innerHTML = filtered
      .map((item) => {
        const checked = selectedQuestionIds.has(item.id);

        return `
        <div class="question-item">
          <input
            type="checkbox"
            class="form-check-input question-checkbox"
            value="${escapeHTML(item.id)}"
            ${checked ? "checked" : ""}
          >

          <span class="question-item-content">
            <strong>${escapeHTML(item.title)}</strong>
            <small>
              ${escapeHTML(item.subject || "Tanpa subtes")}
              ${item.difficulty ? " • " + escapeHTML(item.difficulty) : ""}
            </small>
            <small class="question-preview">
              ${escapeHTML(item.question_text || "").slice(0, 130)}
            </small>
          </span>

          <span class="question-item-actions">
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm"
              data-question-action="edit"
              data-id="${escapeHTML(item.id)}"
              title="Edit soal"
            >
              <i class="bi bi-pencil"></i>
            </button>

            <button
              type="button"
              class="btn btn-outline-danger btn-sm"
              data-question-action="delete"
              data-id="${escapeHTML(item.id)}"
              title="Hapus soal"
            >
              <i class="bi bi-trash"></i>
            </button>
          </span>
        </div>
      `;
      })
      .join("");

    questionList.querySelectorAll(".question-checkbox").forEach((checkbox) => {
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          selectedQuestionIds.add(checkbox.value);
        } else {
          selectedQuestionIds.delete(checkbox.value);
        }

        updateSelectedQuestionCount();
      });
    });
  }

  function updateSelectedQuestionCount() {
    selectedQuestionCount.textContent = selectedQuestionIds.size;
  }

  // =========================================
  // FORM SOAL TRYOUT
  // =========================================

  function resetQuestionForm() {
    questionForm.reset();

    questionId.value = "";
    questionTitle.value = "";
    questionSubject.value = "Penalaran Umum";
    questionDifficulty.value = "medium";
    questionText.value = "";
    questionExplanation.value = "";

    ["A", "B", "C", "D", "E"].forEach((label) => {
      const input = document.getElementById("option" + label);
      if (input) input.value = "";
    });

    const firstRadio = document.querySelector(
      'input[name="correctOption"][value="A"]',
    );

    if (firstRadio) firstRadio.checked = true;
  }

  function openAddQuestionModal() {
    editingQuestionId = null;
    resetQuestionForm();

    questionModalTitle.textContent = "Tambah Soal Tryout";
    saveQuestionBtn.textContent = "Simpan Soal";

    questionModal.show();
  }

  async function openEditQuestionModal(id) {
    const question = questionBank.find((item) => item.id === id);
    if (!question) return;

    editingQuestionId = id;
    resetQuestionForm();

    questionId.value = id;
    questionTitle.value = question.title || "";
    questionSubject.value = question.subject || "";
    questionDifficulty.value = question.difficulty || "medium";
    questionText.value = question.question_text || "";

    try {
      const { data: options, error: optionError } = await supabaseClient
        .from("tryout_question_options")
        .select("id, option_label, option_text")
        .eq("question_id", id)
        .order("option_label", { ascending: true });

      if (optionError) throw optionError;

      (options || []).forEach((option) => {
        const input = document.getElementById("option" + option.option_label);
        if (input) input.value = option.option_text || "";
      });

      const { data: answerKey, error: keyError } = await supabaseClient
        .from("tryout_question_answer_keys")
        .select("correct_option_id, explanation")
        .eq("question_id", id)
        .maybeSingle();

      if (keyError) throw keyError;

      if (answerKey) {
        const correctOption = (options || []).find(
          (option) => option.id === answerKey.correct_option_id,
        );

        if (correctOption) {
          const radio = document.querySelector(
            `input[name="correctOption"][value="${correctOption.option_label}"]`,
          );

          if (radio) radio.checked = true;
        }

        questionExplanation.value = answerKey.explanation || "";
      }

      questionModalTitle.textContent = "Edit Soal Tryout";
      saveQuestionBtn.textContent = "Simpan Perubahan";

      questionModal.show();
    } catch (error) {
      showAlert("Gagal mengambil detail soal: " + formatError(error), "danger");
    }
  }

  // =========================================
  // SIMPAN SOAL DAN PILIHAN JAWABAN
  // =========================================

  questionForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = editingQuestionId;

    const title = questionTitle.value.trim();
    const subject = questionSubject.value.trim();
    const text = questionText.value.trim();
    const difficulty = questionDifficulty.value;

    const correctLabel = document.querySelector(
      'input[name="correctOption"]:checked',
    )?.value;

    const labels = ["A", "B", "C", "D", "E"];

    const options = labels.map((label) => ({
      option_label: label,
      option_text:
        document.getElementById("option" + label)?.value.trim() || "",
    }));

    if (!title || !subject || !text) {
      showAlert("Judul, subtes, dan pertanyaan wajib diisi.", "warning");
      return;
    }

    if (options.some((option) => !option.option_text)) {
      showAlert("Semua pilihan jawaban A sampai E wajib diisi.", "warning");
      return;
    }

    if (!correctLabel) {
      showAlert("Tentukan kunci jawaban yang benar.", "warning");
      return;
    }

    saveQuestionBtn.disabled = true;
    saveQuestionBtn.textContent = "Menyimpan...";

    try {
      let savedQuestionId = id;

      const questionPayload = {
        title,
        subject,
        question_text: text,
        difficulty,
      };

      if (id) {
        const { error } = await supabaseClient
          .from("tryout_questions")
          .update(questionPayload)
          .eq("id", id);

        if (error) throw error;
      } else {
        const { data, error } = await supabaseClient
          .from("tryout_questions")
          .insert(questionPayload)
          .select("id")
          .single();

        if (error) throw error;

        savedQuestionId = data.id;
      }

      const { error: deleteKeyError } = await supabaseClient
        .from("tryout_question_answer_keys")
        .delete()
        .eq("question_id", savedQuestionId);

      if (deleteKeyError) throw deleteKeyError;

      const { error: deleteOptionsError } = await supabaseClient
        .from("tryout_question_options")
        .delete()
        .eq("question_id", savedQuestionId);

      if (deleteOptionsError) throw deleteOptionsError;

      const { data: insertedOptions, error: insertOptionsError } =
        await supabaseClient
          .from("tryout_question_options")
          .insert(
            options.map((option) => ({
              question_id: savedQuestionId,
              option_label: option.option_label,
              option_text: option.option_text,
            })),
          )
          .select("id, option_label");

      if (insertOptionsError) throw insertOptionsError;

      const correctOption = insertedOptions.find(
        (option) => option.option_label === correctLabel,
      );

      if (!correctOption) {
        throw new Error("Pilihan jawaban benar tidak ditemukan.");
      }

      const { error: keyInsertError } = await supabaseClient
        .from("tryout_question_answer_keys")
        .insert({
          question_id: savedQuestionId,
          correct_option_id: correctOption.id,
          explanation: questionExplanation.value.trim() || null,
        });

      if (keyInsertError) throw keyInsertError;

      if (!id) {
        selectedQuestionIds.add(savedQuestionId);
      }

      questionModal.hide();

      showAlert(
        id
          ? "Soal tryout berhasil diperbarui."
          : "Soal tryout berhasil ditambahkan.",
      );

      const loaded = await loadQuestionBank();

      if (loaded) {
        renderQuestionList();
        updateSelectedQuestionCount();
      }
    } catch (error) {
      showAlert("Gagal menyimpan soal: " + formatError(error), "danger");
    } finally {
      resetButton(saveQuestionBtn, id ? "Simpan Perubahan" : "Simpan Soal");
    }
  });

  // =========================================
  // HAPUS SOAL TRYOUT
  // =========================================

  async function deleteQuestion(id) {
    const question = questionBank.find((item) => item.id === id);
    if (!question) return;

    try {
      const { count, error: usageError } = await supabaseClient
        .from("test_session_tryout_questions")
        .select("id", { count: "exact", head: true })
        .eq("question_id", id);

      if (usageError) throw usageError;

      if (count > 0) {
        showAlert(
          "Soal tidak dapat dihapus karena masih digunakan dalam paket tryout. Lepaskan soal dari paket terlebih dahulu.",
          "warning",
        );
        return;
      }

      if (!confirm(`Yakin ingin menghapus soal "${question.title}"?`)) {
        return;
      }

      const { error } = await supabaseClient
        .from("tryout_questions")
        .delete()
        .eq("id", id);

      if (error) throw error;

      selectedQuestionIds.delete(id);

      showAlert("Soal tryout berhasil dihapus.");

      const loaded = await loadQuestionBank();

      if (loaded) {
        renderQuestionList();
        updateSelectedQuestionCount();
      }
    } catch (error) {
      showAlert("Gagal menghapus soal: " + formatError(error), "danger");
    }
  }

  // =========================================
  // SIMPAN SOAL KE PAKET
  // =========================================

  saveQuestionsBtn.addEventListener("click", async () => {
    if (!currentPackage) return;

    const target = Number(currentPackage.total_questions || 0);

    if (selectedQuestionIds.size === 0) {
      const confirmation = confirm(
        "Belum ada soal yang dipilih. Tetap simpan paket tanpa soal?",
      );

      if (!confirmation) return;
    } else if (selectedQuestionIds.size !== target) {
      const confirmation = confirm(
        `Jumlah soal yang dipilih adalah ${selectedQuestionIds.size}, ` +
          `sedangkan target paket ${target} soal. Tetap simpan?`,
      );

      if (!confirmation) return;
    }

    saveQuestionsBtn.disabled = true;
    saveQuestionsBtn.textContent = "Memeriksa...";

    try {
      const { count, error: resultError } = await supabaseClient
        .from("test_results")
        .select("id", { count: "exact", head: true })
        .eq("session_id", currentPackage.id);

      if (resultError) throw resultError;

      if (count > 0) {
        throw new Error(
          "Soal paket tidak dapat diubah karena sudah memiliki riwayat pengerjaan siswa.",
        );
      }

      const { data: existingLinks, error: existingError } = await supabaseClient
        .from("test_session_tryout_questions")
        .select("question_id")
        .eq("session_id", currentPackage.id);

      if (existingError) throw existingError;

      const existingIds = new Set(
        (existingLinks || []).map((item) => item.question_id),
      );

      const toDelete = [...existingIds].filter(
        (id) => !selectedQuestionIds.has(id),
      );

      const toInsert = [...selectedQuestionIds].filter(
        (id) => !existingIds.has(id),
      );

      if (toDelete.length > 0) {
        const { error } = await supabaseClient
          .from("test_session_tryout_questions")
          .delete()
          .eq("session_id", currentPackage.id)
          .in("question_id", toDelete);

        if (error) throw error;
      }

      if (toInsert.length > 0) {
        const rows = toInsert.map((questionId, index) => ({
          session_id: currentPackage.id,
          question_id: questionId,
          order_number: existingIds.size + index + 1,
        }));

        const { error } = await supabaseClient
          .from("test_session_tryout_questions")
          .insert(rows);

        if (error) throw error;
      }

      questionsModal.hide();

      showAlert("Soal paket tryout berhasil diperbarui.");

      await loadTryoutPackages();
    } catch (error) {
      showAlert(
        "Gagal memperbarui soal paket: " + formatError(error),
        "danger",
      );
    } finally {
      resetButton(saveQuestionsBtn, "Simpan Soal Paket");
    }
  });

  // =========================================
  // HAPUS PAKET
  // =========================================

  function openDeleteModal(packageId) {
    packageToDelete = tryoutPackages.find((item) => item.id === packageId);

    if (!packageToDelete) return;

    deleteModal.show();
  }

  confirmDeleteTryoutBtn.addEventListener("click", async () => {
    if (!packageToDelete) return;

    confirmDeleteTryoutBtn.disabled = true;
    confirmDeleteTryoutBtn.textContent = "Memeriksa...";

    try {
      const { count, error: resultError } = await supabaseClient
        .from("test_results")
        .select("id", { count: "exact", head: true })
        .eq("session_id", packageToDelete.id);

      if (resultError) throw resultError;

      if (count > 0) {
        throw new Error(
          "Paket tidak dapat dihapus karena sudah memiliki riwayat hasil siswa.",
        );
      }

      const { error: linkError } = await supabaseClient
        .from("test_session_tryout_questions")
        .delete()
        .eq("session_id", packageToDelete.id);

      if (linkError) throw linkError;

      const { error } = await supabaseClient
        .from("test_sessions")
        .delete()
        .eq("id", packageToDelete.id)
        .eq("test_type", "tryout");

      if (error) throw error;

      deleteModal.hide();

      showAlert("Paket tryout berhasil dihapus.");

      packageToDelete = null;
      await loadTryoutPackages();
    } catch (error) {
      showAlert("Gagal menghapus paket: " + formatError(error), "danger");
    } finally {
      resetButton(confirmDeleteTryoutBtn, "Ya, Hapus");
    }
  });

  // =========================================
  // EVENT LISTENER
  // =========================================

  addTryoutBtn.addEventListener("click", openAddModal);

  refreshTryoutBtn.addEventListener("click", loadTryoutPackages);

  searchTryout.addEventListener("input", renderTryoutPackages);

  searchQuestion.addEventListener("input", renderQuestionList);

  filterQuestionSubject.addEventListener("change", renderQuestionList);

  addQuestionBtn.addEventListener("click", openAddQuestionModal);

  questionList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-question-action]");

    if (!button) return;

    const action = button.dataset.questionAction;
    const id = button.dataset.id;

    if (action === "edit") {
      openEditQuestionModal(id);
    }

    if (action === "delete") {
      deleteQuestion(id);
    }
  });

  tryoutTableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const packageId = button.dataset.id;

    if (action === "edit") {
      openEditModal(packageId);
    }

    if (action === "questions") {
      openQuestionsModal(packageId);
    }

    if (action === "delete") {
      openDeleteModal(packageId);
    }
  });

  // =========================================
  // INISIALISASI
  // =========================================

  async function initialize() {
    const isAdmin = await checkAdminAccess();

    if (!isAdmin) return;

    await loadTryoutPackages();
  }

  initialize();
});
