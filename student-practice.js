// ==========================================
// RUANGUTBK - STUDENT PRACTICE
// Autosave + Koreksi Jawaban
// Tanpa Timer
// ==========================================

const practiceList = document.getElementById("practiceList");
const questionArea = document.getElementById("questionArea");
const studentName = document.getElementById("studentName");
const pageMessage = document.getElementById("pageMessage");

let currentStudent = null;
let currentSubject = null;
let currentTopic = null;
let currentQuestions = [];
let selectedAnswers = {};

let pendingSaves = new Map();
let isFinishing = false;

const practiceSubjects = [
  {
    name: "Penalaran Umum",
    icon: "bi-lightbulb",
    description: "Latih kemampuan berpikir logis dan analitis.",
  },
  {
    name: "Pengetahuan dan Pemahaman Umum",
    icon: "bi-book",
    description: "Latih pemahaman terhadap informasi dan pengetahuan umum.",
  },
  {
    name: "Pemahaman Bacaan dan Menulis",
    icon: "bi-pencil-square",
    description: "Latih kemampuan memahami bacaan dan penggunaan bahasa.",
  },
  {
    name: "Pengetahuan Kuantitatif",
    icon: "bi-calculator",
    description: "Latih kemampuan berhitung dan memahami konsep matematika.",
  },
  {
    name: "Literasi Bahasa Indonesia",
    icon: "bi-journal-text",
    description: "Tingkatkan kemampuan memahami teks Bahasa Indonesia.",
  },
  {
    name: "Literasi Bahasa Inggris",
    icon: "bi-translate",
    description: "Tingkatkan kemampuan memahami teks Bahasa Inggris.",
  },
  {
    name: "Penalaran Matematika",
    icon: "bi-graph-up",
    description: "Latih kemampuan menerapkan matematika.",
  },
];

// ==========================================
// UTILITAS
// ==========================================

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[char],
  );
}

function showMessage(message, type = "danger") {
  pageMessage.textContent = message;
  pageMessage.className = `alert alert-${type}`;
  pageMessage.style.display = "block";
}

function hideMessage() {
  pageMessage.style.display = "none";
}

function showEmptyState(title, description) {
  practiceList.innerHTML = `
        <div class="empty-state">
            <i class="bi bi-journal-x"></i>
            <h6>${escapeHTML(title)}</h6>
            <p>${escapeHTML(description)}</p>
        </div>
    `;
}

function showLoading(message) {
  practiceList.innerHTML = `
        <div class="empty-state">
            <i class="bi bi-arrow-repeat"></i>
            <h6>${escapeHTML(message)}</h6>
            <p>Sedang mengambil data dari RuangUTBK.</p>
        </div>
    `;
}

function setPageIntro(title, description) {
  document.querySelector(".page-intro h2").textContent = title;
  document.querySelector(".page-intro p").textContent = description;
}

function getDifficultyLabel(difficulty) {
  const labels = {
    easy: "Mudah",
    medium: "Sedang",
    hard: "Sulit",
  };

  return labels[difficulty] || difficulty || "";
}

// ==========================================
// AUTENTIKASI
// ==========================================

async function getLoggedInStudent() {
  const {
    data: { session },
    error,
  } = await supabaseClient.auth.getSession();

  if (error || !session) {
    window.location.href = "student-login.html";
    return null;
  }

  const user = session.user;

  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "student") {
    await supabaseClient.auth.signOut();
    window.location.href = "student-login.html";
    return null;
  }

  studentName.textContent = profile.full_name || "Siswa";

  return user;
}

// ==========================================
// TAMPILKAN DAFTAR SUBTES
// ==========================================

function renderSubjects() {
  hideMessage();

  questionArea.style.display = "none";
  questionArea.innerHTML = "";

  practiceList.style.display = "block";

  setPageIntro(
    "Latihan Soal",
    "Pilih subtes dan kerjakan latihan berdasarkan subbab. Kamu bisa belajar tanpa batas waktu.",
  );

  practiceList.innerHTML = `
        <div class="row g-3">

            ${practiceSubjects
              .map(
                (subject, index) => `
                <div class="col-md-6 col-xl-4">

                    <div class="practice-card">

                        <div class="practice-icon">
                            <i class="bi ${subject.icon}"></i>
                        </div>

                        <span class="badge text-bg-primary mb-3">
                            Subtes ${index + 1}
                        </span>

                        <h5>${escapeHTML(subject.name)}</h5>

                        <p>${escapeHTML(subject.description)}</p>

                        <button
                            class="primary-button w-100"
                            data-subject="${escapeHTML(subject.name)}">

                            Lihat Subbab
                            <i class="bi bi-arrow-right"></i>

                        </button>

                    </div>

                </div>
            `,
              )
              .join("")}

        </div>
    `;
}

// ==========================================
// AMBIL SUBBAB
// ==========================================

async function loadPracticeTopics(subject) {
  hideMessage();
  showLoading("Memuat daftar subbab...");

  currentSubject = subject;
  currentTopic = null;

  try {
    const { data: topics, error } = await supabaseClient
      .from("practice_topics")
      .select("id, subject, topic_name, description, order_number")
      .eq("subject", subject)
      .eq("is_active", true)
      .order("order_number", { ascending: true });

    if (error) throw error;

    if (!topics || topics.length === 0) {
      renderTopics([]);
      return;
    }

    const topicIds = topics.map((topic) => topic.id);

    const { data: questions, error: questionError } = await supabaseClient
      .from("practice_questions")
      .select("id, topic_id")
      .in("topic_id", topicIds)
      .eq("is_active", true);

    if (questionError) throw questionError;

    const counts = {};

    topics.forEach((topic) => {
      counts[topic.id] = 0;
    });

    (questions || []).forEach((question) => {
      counts[question.topic_id]++;
    });

    renderTopics(topics, counts);
  } catch (error) {
    console.error("Gagal memuat subbab:", error);

    showEmptyState("Subbab gagal dimuat", error.message);

    showMessage("Gagal mengambil subbab: " + error.message);
  }
}

// ==========================================
// TAMPILKAN DAFTAR SUBBAB
// ==========================================

function renderTopics(topics, counts = {}) {
  practiceList.style.display = "block";
  questionArea.style.display = "none";

  setPageIntro(currentSubject, "Pilih subbab yang ingin kamu kerjakan.");

  const backButton = `
        <div class="mb-3">
            <button class="secondary-button" data-action="back-subjects">
                <i class="bi bi-arrow-left"></i>
                Kembali ke Subtes
            </button>
        </div>
    `;

  if (!topics.length) {
    practiceList.innerHTML = `
            ${backButton}

            <div class="empty-state">
                <i class="bi bi-journal-plus"></i>
                <h6>Belum ada subbab</h6>
                <p>Admin belum menambahkan subbab untuk subtes ini.</p>
            </div>
        `;
    return;
  }

  practiceList.innerHTML = `
        ${backButton}

        <div class="row g-3">

            ${topics
              .map((topic, index) => {
                const total = counts[topic.id] || 0;

                return `
                    <div class="col-md-6 col-xl-4">

                        <div class="practice-card">

                            <div class="practice-icon">
                                <i class="bi bi-journal-text"></i>
                            </div>

                            <span class="badge text-bg-primary mb-3">
                                Subbab ${index + 1}
                            </span>

                            <h5>${escapeHTML(topic.topic_name)}</h5>

                            <p>
                                ${escapeHTML(
                                  topic.description ||
                                    "Kerjakan latihan soal pada subbab ini.",
                                )}
                            </p>

                            <div class="practice-meta">
                                <span>
                                    <i class="bi bi-question-circle"></i>
                                    ${total} Soal
                                </span>
                            </div>

                            <button
                                class="primary-button w-100"
                                data-topic-id="${topic.id}"
                                ${total === 0 ? "disabled" : ""}>

                                ${total > 0 ? "Mulai Latihan" : "Belum Tersedia"}

                                <i class="bi bi-arrow-right"></i>

                            </button>

                        </div>

                    </div>
                `;
              })
              .join("")}

        </div>
    `;
}

// ==========================================
// AMBIL SOAL, PILIHAN, DAN JAWABAN TERSIMPAN
// ==========================================

async function loadPracticeQuestions(topicId) {
  hideMessage();
  showLoading("Memuat soal latihan...");

  currentTopic = topicId;
  selectedAnswers = {};
  currentQuestions = [];

  try {
    const { data: questions, error } = await supabaseClient
      .from("practice_questions")
      .select(
        `
                id,
                topic_id,
                title,
                question_text,
                difficulty,
                order_number
            `,
      )
      .eq("topic_id", topicId)
      .eq("is_active", true)
      .order("order_number", { ascending: true });

    if (error) throw error;

    if (!questions || questions.length === 0) {
      throw new Error("Belum ada soal aktif pada subbab ini.");
    }

    const questionIds = questions.map((question) => question.id);

    const { data: options, error: optionError } = await supabaseClient
      .from("practice_options")
      .select(
        `
                    id,
                    question_id,
                    option_label,
                    option_text,
                    order_number
                `,
      )
      .in("question_id", questionIds)
      .order("order_number", { ascending: true });

    if (optionError) throw optionError;

    const { data: savedAnswers, error: answerError } = await supabaseClient
      .from("practice_answers")
      .select("question_id, selected_option_id")
      .eq("student_id", currentStudent.id)
      .in("question_id", questionIds);

    if (answerError) throw answerError;

    (savedAnswers || []).forEach((answer) => {
      if (answer.selected_option_id) {
        selectedAnswers[answer.question_id] = answer.selected_option_id;
      }
    });

    currentQuestions = questions.map((question) => ({
      ...question,

      options: (options || [])
        .filter((option) => option.question_id === question.id)
        .sort((a, b) => a.order_number - b.order_number),
    }));

    renderQuestions();
  } catch (error) {
    console.error("Gagal memuat soal:", error);

    showEmptyState("Soal gagal dimuat", error.message);

    showMessage("Gagal mengambil soal: " + error.message);
  }
}

// ==========================================
// SIMPAN JAWABAN OTOMATIS
// ==========================================

async function savePracticeAnswer(questionId, optionId) {
  const previousSave = pendingSaves.get(questionId);

  // Menunggu penyimpanan sebelumnya agar pilihan terbaru
  // tidak tertimpa oleh proses penyimpanan yang lebih lama.
  const saveTask = (previousSave || Promise.resolve())
    .catch(() => {})
    .then(async () => {
      const { error } = await supabaseClient.from("practice_answers").upsert(
        {
          student_id: currentStudent.id,
          question_id: questionId,
          selected_option_id: optionId,
          answered_at: new Date().toISOString(),
        },
        {
          onConflict: "student_id,question_id",
        },
      );

      if (error) throw error;
    });

  pendingSaves.set(questionId, saveTask);

  try {
    await saveTask;
  } finally {
    if (pendingSaves.get(questionId) === saveTask) {
      pendingSaves.delete(questionId);
    }
  }
}

function updateSaveStatus(message, type = "secondary") {
  const status = document.getElementById("saveStatus");

  if (!status) return;

  status.textContent = message;
  status.className = `small text-${type}`;
}

async function handleAnswerSelection(event) {
  const input = event.target;

  if (!input.matches('input[type="radio"][data-question-id]')) {
    return;
  }

  const questionId = input.dataset.questionId;
  const optionId = input.value;

  selectedAnswers[questionId] = optionId;

  updateSaveStatus("Menyimpan jawaban...", "secondary");

  try {
    await savePracticeAnswer(questionId, optionId);

    // Hanya tampilkan status tersimpan jika tidak ada
    // proses penyimpanan lain yang masih berjalan.
    if (pendingSaves.size === 0) {
      updateSaveStatus("Semua jawaban sudah tersimpan.", "success");
    }
  } catch (error) {
    console.error("Gagal menyimpan jawaban:", error);

    updateSaveStatus(
      "Gagal menyimpan jawaban. Silakan pilih kembali.",
      "danger",
    );

    showMessage("Jawaban gagal disimpan: " + error.message);
  }
}

// ==========================================
// TUNGGU SEMUA AUTOSAVE
// ==========================================

async function waitForPendingSaves() {
  while (pendingSaves.size > 0) {
    const tasks = Array.from(pendingSaves.values());

    const results = await Promise.allSettled(tasks);

    const failed = results.find((result) => result.status === "rejected");

    if (failed) {
      throw failed.reason;
    }
  }
}

// ==========================================
// TAMPILKAN SOAL
// ==========================================

function renderQuestions() {
  practiceList.style.display = "none";
  questionArea.style.display = "block";

  setPageIntro(
    "Latihan Soal",
    "Kerjakan soal dengan teliti. Jawaban akan tersimpan otomatis.",
  );

  questionArea.innerHTML = `
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">

            <div>
                <button
                    class="secondary-button mb-3"
                    data-action="back-topics">

                    <i class="bi bi-arrow-left"></i>
                    Kembali ke Subbab

                </button>

                <h5 class="fw-bold mb-1">
                    ${escapeHTML(currentSubject)}
                </h5>

                <p class="text-secondary small mb-0">
                    Pilih jawaban yang paling tepat. Tidak ada batas waktu.
                </p>
            </div>

            <span class="badge text-bg-primary">
                ${currentQuestions.length} Soal
            </span>

        </div>

        <div class="question-card">
            <div id="saveStatus" class="small text-secondary">
                Jawaban tersimpan otomatis saat dipilih.
            </div>
        </div>

        ${currentQuestions
          .map(
            (question, index) => `
            <div class="question-card">

                <div class="question-number">
                    SOAL ${index + 1}
                    ${
                      question.difficulty
                        ? " · " +
                          escapeHTML(getDifficultyLabel(question.difficulty))
                        : ""
                    }
                </div>

                <div class="question-text">
                    ${escapeHTML(question.question_text)}
                </div>

                <div class="mt-3">

                    ${question.options
                      .map(
                        (option) => `
                        <label class="option-item">

                            <input
                                type="radio"
                                name="question-${question.id}"
                                value="${option.id}"
                                data-question-id="${question.id}"
                                ${
                                  selectedAnswers[question.id] === option.id
                                    ? "checked"
                                    : ""
                                }>

                            <span>
                                <strong>
                                    ${escapeHTML(option.option_label)}.
                                </strong>

                                ${escapeHTML(option.option_text)}
                            </span>

                        </label>
                    `,
                      )
                      .join("")}

                    ${
                      question.options.length === 0
                        ? `
                        <p class="text-danger small">
                            Pilihan jawaban belum tersedia.
                        </p>
                    `
                        : ""
                    }

                </div>

            </div>
        `,
          )
          .join("")}

        <div class="question-card">

            <div class="d-flex justify-content-between align-items-center flex-wrap gap-3">

                <div>
                    <strong>Sudah selesai mengerjakan?</strong>

                    <p class="text-secondary small mb-0">
                        Kamu bisa melihat koreksi setelah menekan tombol ini.
                    </p>
                </div>

                <button
                    class="primary-button"
                    id="finishPracticeButton">

                    Selesaikan dan Koreksi
                    <i class="bi bi-check-circle"></i>

                </button>

            </div>

        </div>
    `;
}

// ==========================================
// SELESAIKAN DAN KOREKSI
// ==========================================

async function finishPractice() {
  if (isFinishing) return;

  const confirmed = confirm(
    "Selesaikan latihan dan lihat hasil koreksi jawabanmu?",
  );

  if (!confirmed) return;

  isFinishing = true;
  hideMessage();

  const button = document.getElementById("finishPracticeButton");

  if (button) {
    button.disabled = true;
    button.textContent = "Memeriksa jawaban...";
  }

  try {
    // Pastikan seluruh autosave selesai sebelum koreksi.
    updateSaveStatus("Memastikan semua jawaban tersimpan...", "secondary");

    await waitForPendingSaves();

    const { data: corrections, error } = await supabaseClient.rpc(
      "get_practice_corrections",
      {
        p_topic_id: currentTopic,
      },
    );

    if (error) throw error;

    if (!Array.isArray(corrections)) {
      throw new Error("Hasil koreksi tidak ditemukan.");
    }

    renderResult(corrections);
  } catch (error) {
    console.error("Gagal mengoreksi jawaban:", error);

    showMessage("Gagal memeriksa jawaban: " + error.message);

    if (button) {
      button.disabled = false;
      button.innerHTML = `
                Coba Lagi
                <i class="bi bi-arrow-repeat"></i>
            `;
    }
  } finally {
    isFinishing = false;
  }
}

// ==========================================
// TAMPILKAN HASIL DAN PEMBAHASAN
// ==========================================

function renderResult(corrections) {
  const resultMap = {};

  corrections.forEach((item) => {
    resultMap[item.question_id] = item;
  });

  let correct = 0;
  let wrong = 0;
  let unanswered = 0;

  currentQuestions.forEach((question) => {
    const result = resultMap[question.id];

    if (!result || !result.selected_option_id) {
      unanswered++;
    } else if (result.is_correct === true) {
      correct++;
    } else {
      wrong++;
    }
  });

  const total = currentQuestions.length;

  const percentage = total ? (correct / total) * 100 : 0;

  questionArea.innerHTML = `
        <div class="result-card mb-4">

            <div class="mb-3">
                <i
                    class="bi bi-trophy-fill text-warning"
                    style="font-size:45px;">
                </i>
            </div>

            <h4 class="fw-bold">
                Latihan Selesai!
            </h4>

            <p class="text-secondary">
                Berikut hasil dan koreksi jawabanmu.
            </p>

            <div class="result-score">
                ${percentage.toFixed(1)}%
            </div>

            <p class="text-secondary small">
                Persentase jawaban benar
            </p>

            <hr>

            <div class="row g-3 text-center">

                <div class="col-4">
                    <h4 class="fw-bold text-success">
                        ${correct}
                    </h4>
                    <small class="text-secondary">Benar</small>
                </div>

                <div class="col-4">
                    <h4 class="fw-bold text-danger">
                        ${wrong}
                    </h4>
                    <small class="text-secondary">Salah</small>
                </div>

                <div class="col-4">
                    <h4 class="fw-bold text-secondary">
                        ${unanswered}
                    </h4>
                    <small class="text-secondary">Kosong</small>
                </div>

            </div>

            <p class="text-secondary small mt-3 mb-0">
                Total ${total} soal
            </p>

        </div>

        <h5 class="fw-bold mb-3">
            Pembahasan Jawaban
        </h5>

        ${currentQuestions
          .map((question, index) => {
            const result = resultMap[question.id];

            const isCorrect = result?.is_correct === true;
            const isAnswered = !!result?.selected_option_id;

            return `
                <div class="question-card">

                    <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">

                        <div class="question-number mb-0">
                            SOAL ${index + 1}
                        </div>

                        <span class="badge ${
                          isCorrect
                            ? "text-bg-success"
                            : isAnswered
                              ? "text-bg-danger"
                              : "text-bg-secondary"
                        }">

                            ${
                              isCorrect
                                ? "Benar"
                                : isAnswered
                                  ? "Salah"
                                  : "Belum Dijawab"
                            }

                        </span>

                    </div>

                    <div class="question-text">
                        ${escapeHTML(question.question_text)}
                    </div>

                    <div class="mt-3">

                        ${question.options
                          .map((option) => {
                            const isSelected =
                              option.id === result?.selected_option_id;

                            const isAnswer =
                              option.id === result?.correct_option_id;

                            let style = "";

                            if (isAnswer) {
                              style = `
                                    border-color:#16a34a;
                                    background:#f0fdf4;
                                `;
                            } else if (isSelected && !isAnswer) {
                              style = `
                                    border-color:#dc2626;
                                    background:#fef2f2;
                                `;
                            }

                            return `
                                <div
                                    class="option-item"
                                    style="${style}">

                                    <span>

                                        <strong>
                                            ${escapeHTML(option.option_label)}.
                                        </strong>

                                        ${escapeHTML(option.option_text)}

                                        ${
                                          isAnswer
                                            ? '<span class="text-success fw-bold"> (Jawaban benar)</span>'
                                            : ""
                                        }

                                        ${
                                          isSelected && !isAnswer
                                            ? '<span class="text-danger fw-bold"> (Jawabanmu)</span>'
                                            : ""
                                        }

                                    </span>

                                </div>
                            `;
                          })
                          .join("")}

                    </div>

                    <div
                        class="mt-3 p-3 rounded"
                        style="background:#f5f8fd;">

                        <strong class="small">
                            Pembahasan:
                        </strong>

                        <p class="small text-secondary mb-0 mt-2">
                            ${escapeHTML(
                              result?.explanation ||
                                "Pembahasan belum tersedia.",
                            )}
                        </p>

                    </div>

                </div>
            `;
          })
          .join("")}

        <div class="d-flex flex-wrap gap-2 mb-4">

            <button
                class="primary-button"
                id="backToTopicsButton">

                <i class="bi bi-arrow-left"></i>
                Kembali ke Subbab

            </button>

            <button
                class="secondary-button"
                id="backToSubjectsButton">

                Pilih Subtes Lain

            </button>

        </div>
    `;

  document
    .getElementById("backToTopicsButton")
    .addEventListener("click", function () {
      questionArea.style.display = "none";
      questionArea.innerHTML = "";

      loadPracticeTopics(currentSubject);
    });

  document
    .getElementById("backToSubjectsButton")
    .addEventListener("click", function () {
      resetPracticeState();
      renderSubjects();
    });
}

// ==========================================
// RESET DATA LATIHAN
// ==========================================

function resetPracticeState() {
  currentSubject = null;
  currentTopic = null;
  currentQuestions = [];
  selectedAnswers = {};
  pendingSaves.clear();
}

// ==========================================
// NAVIGASI SUBTES DAN SUBBAB
// ==========================================

practiceList.addEventListener("click", async function (event) {
  const subjectButton = event.target.closest("[data-subject]");

  if (subjectButton) {
    await loadPracticeTopics(subjectButton.dataset.subject);

    return;
  }

  const topicButton = event.target.closest("[data-topic-id]");

  if (topicButton && !topicButton.disabled) {
    await loadPracticeQuestions(topicButton.dataset.topicId);

    return;
  }

  const actionButton = event.target.closest("[data-action]");

  if (actionButton?.dataset.action === "back-subjects") {
    resetPracticeState();
    renderSubjects();
  }
});

// ==========================================
// EVENT JAWABAN
// ==========================================

questionArea.addEventListener("change", handleAnswerSelection);

// ==========================================
// KEMBALI KE SUBBAB
// ==========================================

questionArea.addEventListener("click", function (event) {
  const backButton = event.target.closest('[data-action="back-topics"]');

  if (backButton) {
    loadPracticeTopics(currentSubject);
    return;
  }

  const finishButton = event.target.closest("#finishPracticeButton");

  if (finishButton) {
    finishPractice();
  }
});

// ==========================================
// LOGOUT
// ==========================================

document
  .getElementById("logoutButton")
  .addEventListener("click", async function () {
    await supabaseClient.auth.signOut();

    window.location.href = "student-login.html";
  });

// ==========================================
// MOBILE SIDEBAR
// ==========================================

document
  .getElementById("mobileMenuButton")
  .addEventListener("click", function () {
    document.getElementById("sidebar").classList.toggle("show");
  });

// ==========================================
// INISIALISASI
// ==========================================

async function initStudentPractice() {
  try {
    currentStudent = await getLoggedInStudent();

    if (!currentStudent) return;

    renderSubjects();
  } catch (error) {
    console.error("Gagal menginisialisasi latihan:", error);

    showMessage("Gagal memuat halaman latihan: " + error.message);
  }
}

initStudentPractice();
