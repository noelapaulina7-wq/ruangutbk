let questions = [];
let deleteQuestionId = null;

let questionModal;
let deleteModal;

const subjects = [
  "Penalaran Umum",
  "Pengetahuan dan Pemahaman Umum",
  "Pemahaman Bacaan dan Menulis",
  "Pengetahuan Kuantitatif",
  "Literasi dalam Bahasa Indonesia",
  "Literasi dalam Bahasa Inggris",
  "Penalaran Matematika",
];

const optionLabels = ["A", "B", "C", "D", "E"];

document.addEventListener("DOMContentLoaded", async () => {
  questionModal = new bootstrap.Modal(document.getElementById("questionModal"));

  deleteModal = new bootstrap.Modal(
    document.getElementById("deleteQuestionModal"),
  );

  document
    .getElementById("saveQuestionBtn")
    .addEventListener("click", saveQuestion);

  document
    .getElementById("confirmDeleteBtn")
    .addEventListener("click", deleteQuestion);

  document
    .getElementById("searchQuestion")
    .addEventListener("input", renderQuestions);

  document
    .getElementById("filterSubject")
    .addEventListener("change", renderQuestions);

  document
    .getElementById("filterDifficulty")
    .addEventListener("change", renderQuestions);

  await loadQuestions();
});

// ================================
// MEMUAT DATA SOAL
// ================================

async function loadQuestions() {
  const tableBody = document.getElementById("questionTableBody");

  tableBody.innerHTML = `
        <tr>
            <td colspan="5" class="text-center py-4">
                Memuat data soal...
            </td>
        </tr>
    `;

  const { data, error } = await supabaseClient
    .from("questions")
    .select(
      `
            id,
            title,
            subject,
            question_text,
            difficulty,
            created_at
        `,
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Gagal memuat soal:", error);

    tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger py-4">
                    Gagal memuat data soal.
                    Periksa koneksi dan kebijakan database.
                </td>
            </tr>
        `;

    return;
  }

  questions = data || [];

  updateStatistics();
  renderQuestions();
}

// ================================
// STATISTIK SOAL
// ================================

function updateStatistics() {
  document.getElementById("totalQuestions").textContent = questions.length;

  const uniqueSubjects = new Set(questions.map((question) => question.subject));

  document.getElementById("totalSubjects").textContent = uniqueSubjects.size;
}

// ================================
// MENAMPILKAN SOAL
// ================================

function renderQuestions() {
  const tableBody = document.getElementById("questionTableBody");

  const keyword = document
    .getElementById("searchQuestion")
    .value.toLowerCase()
    .trim();

  const selectedSubject = document.getElementById("filterSubject").value;

  const selectedDifficulty = document.getElementById("filterDifficulty").value;

  const filteredQuestions = questions.filter((question) => {
    const matchKeyword =
      (question.title || "").toLowerCase().includes(keyword) ||
      (question.question_text || "").toLowerCase().includes(keyword);

    const matchSubject =
      !selectedSubject || question.subject === selectedSubject;

    const matchDifficulty =
      !selectedDifficulty || question.difficulty === selectedDifficulty;

    return matchKeyword && matchSubject && matchDifficulty;
  });

  document.getElementById("displayedQuestions").textContent =
    filteredQuestions.length;

  if (filteredQuestions.length === 0) {
    tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    Belum ada soal yang sesuai.
                </td>
            </tr>
        `;

    return;
  }

  tableBody.innerHTML = filteredQuestions
    .map(
      (question, index) => `
        <tr>
            <td>${index + 1}</td>

            <td>
                <div class="fw-semibold">
                    ${escapeHTML(question.title)}
                </div>

                <small class="text-muted">
                    ${escapeHTML(question.question_text)}
                </small>
            </td>

            <td>
                ${escapeHTML(question.subject)}
            </td>

            <td>
                ${getDifficultyBadge(question.difficulty)}
            </td>

            <td>
                <div class="d-flex gap-2">

                    <button
                        class="btn btn-sm btn-outline-primary"
                        onclick="editQuestion('${question.id}')">
                        Edit
                    </button>

                    <button
                        class="btn btn-sm btn-outline-danger"
                        onclick="confirmDeleteQuestion('${question.id}')">
                        Hapus
                    </button>

                </div>
            </td>
        </tr>
    `,
    )
    .join("");
}

// ================================
// BADGE KESULITAN
// ================================

function getDifficultyBadge(difficulty) {
  const labels = {
    easy: "Mudah",
    medium: "Sedang",
    hard: "Sulit",
  };

  const colors = {
    easy: "success",
    medium: "warning",
    hard: "danger",
  };

  const label = labels[difficulty] || difficulty;
  const color = colors[difficulty] || "secondary";

  return `
        <span class="badge bg-${color}">
            ${escapeHTML(label)}
        </span>
    `;
}

// ================================
// ESCAPE HTML
// ================================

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

// ================================
// MEMBUKA MODAL TAMBAH SOAL
// ================================

function openAddQuestionModal() {
  document.getElementById("questionForm").reset();

  document.getElementById("questionId").value = "";

  document.getElementById("questionModalTitle").textContent = "Tambah Soal";

  document.getElementById("saveQuestionBtn").textContent = "Simpan Soal";

  document.getElementById("questionDifficulty").value = "medium";

  questionModal.show();
}

// ================================
// MENGAMBIL DATA FORM
// ================================

function getQuestionFormData() {
  const title = document.getElementById("questionTitle").value.trim();

  const subject = document.getElementById("questionSubject").value;

  const difficulty = document.getElementById("questionDifficulty").value;

  const questionText = document.getElementById("questionText").value.trim();

  const explanation = document
    .getElementById("questionExplanation")
    .value.trim();

  const options = optionLabels.map((label) => ({
    option_label: label,
    option_text: document.getElementById(`option${label}`).value.trim(),
  }));

  const correctAnswer = document.getElementById("correctAnswer").value;

  if (!title || !subject || !questionText || !explanation) {
    throw new Error("Semua informasi soal wajib diisi.");
  }

  if (!subjects.includes(subject)) {
    throw new Error("Subtes tidak valid.");
  }

  if (!["easy", "medium", "hard"].includes(difficulty)) {
    throw new Error("Tingkat kesulitan tidak valid.");
  }

  if (options.some((option) => !option.option_text)) {
    throw new Error("Semua pilihan jawaban A sampai E wajib diisi.");
  }

  if (!optionLabels.includes(correctAnswer)) {
    throw new Error("Pilih kunci jawaban terlebih dahulu.");
  }

  return {
    title,
    subject,
    difficulty,
    questionText,
    explanation,
    options,
    correctAnswer,
  };
}

// ================================
// SIMPAN SOAL BARU / EDIT SOAL
// ================================

async function saveQuestion() {
  const saveButton = document.getElementById("saveQuestionBtn");

  const questionId = document.getElementById("questionId").value;

  saveButton.disabled = true;
  saveButton.textContent = "Menyimpan...";

  try {
    const formData = getQuestionFormData();

    let savedQuestionId = questionId;

    if (questionId) {
      const { error } = await supabaseClient
        .from("questions")
        .update({
          title: formData.title,
          subject: formData.subject,
          question_text: formData.questionText,
          difficulty: formData.difficulty,
        })
        .eq("id", questionId);

      if (error) throw error;
    } else {
      const { data, error } = await supabaseClient
        .from("questions")
        .insert({
          title: formData.title,
          subject: formData.subject,
          question_text: formData.questionText,
          difficulty: formData.difficulty,
        })
        .select("id")
        .single();

      if (error) throw error;

      savedQuestionId = data.id;
    }

    // Ambil pilihan jawaban yang sudah tersedia
    const { data: existingOptions, error: optionFetchError } =
      await supabaseClient
        .from("question_options")
        .select("id, option_label")
        .eq("question_id", savedQuestionId);

    if (optionFetchError) throw optionFetchError;

    const existingMap = new Map(
      (existingOptions || []).map((option) => [option.option_label, option.id]),
    );

    // Simpan atau perbarui pilihan A-E
    for (const option of formData.options) {
      const existingId = existingMap.get(option.option_label);

      if (existingId) {
        const { error } = await supabaseClient
          .from("question_options")
          .update({
            option_text: option.option_text,
          })
          .eq("id", existingId);

        if (error) throw error;
      } else {
        const { error } = await supabaseClient.from("question_options").insert({
          question_id: savedQuestionId,
          option_label: option.option_label,
          option_text: option.option_text,
        });

        if (error) throw error;
      }
    }

    // Ambil ID pilihan yang menjadi jawaban benar
    const { data: correctOption, error: correctOptionError } =
      await supabaseClient
        .from("question_options")
        .select("id")
        .eq("question_id", savedQuestionId)
        .eq("option_label", formData.correctAnswer)
        .single();

    if (correctOptionError) throw correctOptionError;

    // Simpan kunci jawaban dan pembahasan
    const { error: answerError } = await supabaseClient
      .from("question_answer_keys")
      .upsert(
        {
          question_id: savedQuestionId,
          correct_option_id: correctOption.id,
          explanation: formData.explanation,
        },
        {
          onConflict: "question_id",
        },
      );

    if (answerError) throw answerError;

    alert(
      questionId ? "Soal berhasil diperbarui!" : "Soal berhasil ditambahkan!",
    );

    questionModal.hide();

    await loadQuestions();
  } catch (error) {
    console.error("Gagal menyimpan soal:", error);

    alert("Gagal menyimpan soal: " + error.message);
  } finally {
    saveButton.disabled = false;

    saveButton.textContent = questionId ? "Simpan Perubahan" : "Simpan Soal";
  }
}

// ================================
// EDIT SOAL
// ================================

async function editQuestion(id) {
  const question = questions.find((item) => item.id === id);

  if (!question) {
    alert("Data soal tidak ditemukan.");
    return;
  }

  try {
    const { data: options, error: optionsError } = await supabaseClient
      .from("question_options")
      .select("id, option_label, option_text")
      .eq("question_id", id);

    if (optionsError) throw optionsError;

    const { data: answerKey, error: answerError } = await supabaseClient
      .from("question_answer_keys")
      .select("correct_option_id, explanation")
      .eq("question_id", id)
      .maybeSingle();

    if (answerError) throw answerError;

    document.getElementById("questionId").value = question.id;
    document.getElementById("questionTitle").value = question.title;
    document.getElementById("questionSubject").value = question.subject;
    document.getElementById("questionDifficulty").value = question.difficulty;

    document.getElementById("questionText").value = question.question_text;

    optionLabels.forEach((label) => {
      const option = (options || []).find(
        (item) => item.option_label === label,
      );

      document.getElementById(`option${label}`).value = option
        ? option.option_text
        : "";
    });

    document.getElementById("questionExplanation").value =
      answerKey?.explanation || "";

    const correctOption = (options || []).find(
      (option) => option.id === answerKey?.correct_option_id,
    );

    document.getElementById("correctAnswer").value =
      correctOption?.option_label || "";

    document.getElementById("questionModalTitle").textContent = "Edit Soal";

    document.getElementById("saveQuestionBtn").textContent = "Simpan Perubahan";

    questionModal.show();
  } catch (error) {
    console.error("Gagal mengambil detail soal:", error);

    alert("Gagal membuka soal: " + error.message);
  }
}

// ================================
// KONFIRMASI HAPUS
// ================================

function confirmDeleteQuestion(id) {
  deleteQuestionId = id;
  deleteModal.show();
}

// ================================
// HAPUS SOAL
// ================================

async function deleteQuestion() {
  if (!deleteQuestionId) return;

  const button = document.getElementById("confirmDeleteBtn");

  button.disabled = true;
  button.textContent = "Menghapus...";

  try {
    // Jangan hapus soal yang sudah dipakai paket tryout/latihan
    const { count, error: usageError } = await supabaseClient
      .from("test_session_questions")
      .select("id", { count: "exact", head: true })
      .eq("question_id", deleteQuestionId);

    if (usageError) throw usageError;

    if (count > 0) {
      alert(
        "Soal ini sudah digunakan dalam paket latihan atau tryout. " +
          "Hapus soal dari paket terlebih dahulu sebelum menghapusnya.",
      );

      return;
    }

    // Hapus kunci jawaban
    const { error: answerError } = await supabaseClient
      .from("question_answer_keys")
      .delete()
      .eq("question_id", deleteQuestionId);

    if (answerError) throw answerError;

    // Hapus pilihan jawaban
    const { error: optionsError } = await supabaseClient
      .from("question_options")
      .delete()
      .eq("question_id", deleteQuestionId);

    if (optionsError) throw optionsError;

    // Hapus soal
    const { error: questionError } = await supabaseClient
      .from("questions")
      .delete()
      .eq("id", deleteQuestionId);

    if (questionError) throw questionError;

    alert("Soal berhasil dihapus!");

    deleteModal.hide();

    deleteQuestionId = null;

    await loadQuestions();
  } catch (error) {
    console.error("Gagal menghapus soal:", error);

    alert("Gagal menghapus soal: " + error.message);
  } finally {
    button.disabled = false;
    button.textContent = "Hapus Soal";
  }
}
