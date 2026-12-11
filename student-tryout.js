// ==========================================
// RUANGUTBK - SIMULASI UTBK-SNBT
// JUMLAH SOAL FLEKSIBEL SESUAI PAKET ADMIN
// ==========================================

// Deskripsi subtes. Daftar subtes akan dibuat otomatis
// berdasarkan soal yang terhubung ke paket tryout.
const SUBJECT_DESCRIPTIONS = {
  "Penalaran Umum": "Kemampuan penalaran umum",
  "Pengetahuan dan Pemahaman Umum": "Pengetahuan dan pemahaman umum",
  "Pemahaman Bacaan dan Menulis": "Pemahaman bacaan dan menulis",
  "Pengetahuan Kuantitatif": "Pengetahuan kuantitatif",
  "Literasi Bahasa Indonesia": "Literasi bahasa Indonesia",
  "Literasi Bahasa Inggris": "Literasi bahasa Inggris",
  "Penalaran Matematika": "Penalaran matematika",
};

// Daftar subtes mengikuti isi paket yang dipilih.
let SUBJECTS = [];

const DEFAULT_DURATION = 195 * 60;

// ==========================================
// STATE
// ==========================================

let currentUser = null;
let currentProfile = null;
let tryoutSession = null;

let questions = [];
let options = [];

let currentQuestionIndex = 0;
let currentSubject = "";

let answers = {};

let examStartedAt = null;
let timerInterval = null;

let isFinishing = false;
let savingCount = 0;
let finishRequested = false;

// ==========================================
// ELEMENT HTML
// ==========================================

const introSection = document.getElementById("introSection");
const examSection = document.getElementById("examSection");
const resultSection = document.getElementById("resultSection");

const startButton = document.getElementById("startButton");
const finishButton = document.getElementById("finishButton");

const questionText = document.getElementById("questionText");
const questionTitle = document.getElementById("questionTitle");
const optionContainer = document.getElementById("optionContainer");

const questionNavigation = document.getElementById("questionNavigation");
const subjectNavigation = document.getElementById("subjectNavigation");

const timerElement = document.getElementById("timer");
const introMessage = document.getElementById("introMessage");

// ==========================================
// HELPER
// ==========================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    }[character];
  });
}

function showSection(section) {
  introSection.classList.add("hidden");
  examSection.classList.add("hidden");
  resultSection.classList.add("hidden");

  section.classList.remove("hidden");

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

function getSubjectQuestions(subjectName) {
  return questions.filter((question) => question.subject === subjectName);
}

function getStorageKey() {
  return `ruangutbk_tryout_${currentUser.id}_${tryoutSession.id}`;
}

function getDurationSeconds() {
  const minutes = Number(tryoutSession?.duration_minutes);

  return minutes > 0 ? minutes * 60 : DEFAULT_DURATION;
}

function getAnsweredCount() {
  return Object.keys(answers).filter((questionId) => answers[questionId])
    .length;
}

function saveLocalAnswers() {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(answers));
  } catch (error) {
    console.error("Gagal menyimpan cache jawaban:", error);
  }
}

function loadLocalAnswers() {
  try {
    const saved = localStorage.getItem(getStorageKey());

    answers = saved ? JSON.parse(saved) : {};

    if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
      answers = {};
    }

    // Hanya gunakan jawaban untuk soal dalam paket ini.
    const validQuestionIds = new Set(questions.map((question) => question.id));

    Object.keys(answers).forEach((questionId) => {
      if (!validQuestionIds.has(questionId)) {
        delete answers[questionId];
      }
    });
  } catch (error) {
    console.error("Gagal membaca cache jawaban:", error);
    answers = {};
  }
}

function showIntroMessage(type, message) {
  introMessage.innerHTML = `
    <div class="alert alert-${type} mt-3">
      ${message}
    </div>
  `;
}

function setStartButton(label, disabled = false) {
  startButton.disabled = disabled;
  startButton.innerHTML = label;
}

// ==========================================
// MEMBUAT DAFTAR SUBTES OTOMATIS
// ==========================================

function generateSubjects() {
  const subjectNames = [
    ...new Set(questions.map((question) => question.subject)),
  ];

  SUBJECTS = subjectNames.map((name) => ({
    name,
    description: SUBJECT_DESCRIPTIONS[name] || name,
  }));

  if (SUBJECTS.length > 0) {
    currentSubject = SUBJECTS[0].name;
  }
}

// ==========================================
// LOGIN DAN PROFIL
// ==========================================

async function checkStudent() {
  const {
    data: { user },
    error,
  } = await supabaseClient.auth.getUser();

  if (error || !user) {
    window.location.href = "student-login.html";
    return false;
  }

  currentUser = user;

  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "student") {
    alert("Halaman ini hanya dapat diakses oleh akun siswa.");

    await supabaseClient.auth.signOut();

    window.location.href = "student-login.html";

    return false;
  }

  currentProfile = profile;

  return true;
}

// ==========================================
// AMBIL PAKET TRYOUT
// ==========================================

async function loadTryoutSession() {
  const { data, error } = await supabaseClient
    .from("test_sessions")
    .select("*")
    .eq("test_type", "tryout")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("Paket tryout belum tersedia.");
  }

  tryoutSession = data;

  // Ambil daftar soal yang terhubung dengan paket.
  const { data: sessionQuestions, error: sessionError } = await supabaseClient
    .from("test_session_questions")
    .select("question_id, order_number")
    .eq("session_id", tryoutSession.id)
    .order("order_number", { ascending: true });

  if (sessionError) {
    throw sessionError;
  }

  if (!sessionQuestions || sessionQuestions.length === 0) {
    throw new Error("Belum ada soal yang dimasukkan ke paket tryout.");
  }

  const questionIds = sessionQuestions.map((item) => item.question_id);

  // Ambil detail soal berdasarkan ID yang terhubung.
  const { data: questionData, error: questionError } = await supabaseClient
    .from("questions")
    .select("id, title, subject, question_text")
    .in("id", questionIds);

  if (questionError) {
    throw questionError;
  }

  const questionMap = new Map(
    (questionData || []).map((question) => [question.id, question]),
  );

  // Susunan soal mengikuti urutan relasi paket.
  questions = sessionQuestions
    .map((item) => questionMap.get(item.question_id))
    .filter(Boolean);

  if (questions.length === 0) {
    throw new Error(
      "Soal dalam paket tidak dapat ditemukan. Periksa kembali hubungan soal dan paket.",
    );
  }

  // Soal tanpa subtes tetap bisa ditampilkan.
  questions.forEach((question) => {
    if (!question.subject) {
      question.subject = "Tanpa Subtes";
    }
  });

  // Buat daftar subtes berdasarkan isi paket.
  generateSubjects();

  // Ambil pilihan jawaban.
  const { data: optionData, error: optionError } = await supabaseClient
    .from("question_options")
    .select("id, question_id, option_label, option_text")
    .in("question_id", questionIds)
    .order("option_label", { ascending: true });

  if (optionError) {
    throw optionError;
  }

  options = optionData || [];

  // Pastikan setiap soal mempunyai pilihan jawaban.
  const invalidQuestion = questions.find((question) => {
    const questionOptions = options.filter(
      (option) => option.question_id === question.id,
    );

    return questionOptions.length < 2;
  });

  if (invalidQuestion) {
    throw new Error(
      `Soal "${invalidQuestion.title}" belum memiliki pilihan jawaban yang cukup.`,
    );
  }

  // Tampilkan jumlah soal sesuai isi paket.
  document.getElementById("totalQuestions").textContent = questions.length;

  document.getElementById("studentName").textContent =
    currentProfile.full_name || "Peserta";

  renderSubjectList();

  // Paket dapat dimulai selama memiliki soal.
  setStartButton('<i class="bi bi-play-fill"></i> Mulai Tryout', false);

  showIntroMessage(
    "success",
    `Paket tryout siap dikerjakan dengan ${questions.length} soal dan durasi ${tryoutSession.duration_minutes || 195} menit.`,
  );

  await checkExistingAttempt();
}

// ==========================================
// TAMPILKAN DAFTAR SUBTES
// ==========================================

function renderSubjectList() {
  const container = document.getElementById("subjectList");

  container.innerHTML = SUBJECTS.map((subject, index) => {
    const count = getSubjectQuestions(subject.name).length;

    return `
        <div class="d-flex justify-content-between
          align-items-center py-3 border-bottom">

          <div>
            <div class="fw-semibold">
              ${index + 1}. ${escapeHTML(subject.name)}
            </div>

            <small class="muted">
              ${escapeHTML(subject.description)}
            </small>
          </div>

          <span class="badge bg-light text-dark">
            ${count} soal
          </span>

        </div>
      `;
  }).join("");
}

// ==========================================
// CEK PENGERJAAN SEBELUMNYA
// ==========================================

async function checkExistingAttempt() {
  const { data, error } = await supabaseClient
    .from("test_results")
    .select("id, started_at, completed_at")
    .eq("student_id", currentUser.id)
    .eq("session_id", tryoutSession.id)
    .maybeSingle();

  if (error) {
    console.error("Gagal memeriksa pengerjaan:", error);

    showIntroMessage(
      "warning",
      "Status pengerjaan sebelumnya belum dapat diperiksa. Silakan muat ulang halaman.",
    );

    setStartButton('<i class="bi bi-arrow-clockwise"></i> Muat Ulang', false);

    startButton.onclick = () => window.location.reload();

    return;
  }

  if (!data) {
    return;
  }

  // Siswa sudah menyelesaikan tryout.
  if (data.completed_at) {
    setStartButton(
      '<i class="bi bi-check-circle"></i> Tryout Sudah Selesai',
      true,
    );

    showIntroMessage(
      "info",
      "Kamu sudah menyelesaikan paket tryout ini. Berikut hasil pengerjaan sebelumnya.",
    );

    await loadTryoutResult();

    return;
  }

  // Siswa memiliki pengerjaan yang belum selesai.
  if (data.started_at) {
    loadLocalAnswers();

    examStartedAt = data.started_at;

    currentQuestionIndex = 0;

    setStartButton('<i class="bi bi-play-fill"></i> Lanjutkan Tryout', false);

    showIntroMessage(
      "info",
      "Kamu memiliki pengerjaan tryout yang belum selesai. Sesi sebelumnya akan dilanjutkan.",
    );

    showSection(examSection);

    renderExam();

    startTimer();
  }
}

// ==========================================
// MULAI TRYOUT
// ==========================================

async function startTryout() {
  if (questions.length === 0) {
    alert("Paket tryout belum memiliki soal.");
    return;
  }

  const duration = Number(tryoutSession.duration_minutes || 195);

  const confirmation = confirm(
    "Kamu akan memulai simulasi tryout.\n\n" +
      "Durasi: " +
      duration +
      " menit\n" +
      "Jumlah: " +
      questions.length +
      " soal\n\n" +
      "Paket ini hanya dapat dikerjakan satu kali. Lanjutkan?",
  );

  if (!confirmation) {
    return;
  }

  startButton.disabled = true;

  startButton.innerHTML =
    '<span class="spinner-border spinner-border-sm"></span> Memulai...';

  try {
    const { data, error } = await supabaseClient.rpc("start_test", {
      p_session_id: tryoutSession.id,
    });

    if (error) {
      throw error;
    }

    if (!data || data.success === false) {
      throw new Error(data?.message || "Gagal memulai tryout.");
    }

    const { data: result, error: resultError } = await supabaseClient
      .from("test_results")
      .select("started_at, completed_at")
      .eq("student_id", currentUser.id)
      .eq("session_id", tryoutSession.id)
      .single();

    if (resultError || !result) {
      throw new Error("Tidak dapat membaca waktu mulai tryout.");
    }

    if (result.completed_at) {
      alert("Tryout ini sudah pernah diselesaikan.");

      window.location.reload();

      return;
    }

    examStartedAt = result.started_at;

    answers = {};

    saveLocalAnswers();

    currentQuestionIndex = 0;

    showSection(examSection);

    renderExam();

    startTimer();
  } catch (error) {
    console.error(error);

    alert(error.message || "Terjadi kesalahan saat memulai tryout.");

    startButton.disabled = false;

    startButton.innerHTML = '<i class="bi bi-play-fill"></i> Mulai Tryout';
  }
}

// ==========================================
// NAVIGASI SUBTES
// ==========================================

function renderSubjectNavigation() {
  subjectNavigation.innerHTML = SUBJECTS.map((subject) => {
    const count = getSubjectQuestions(subject.name).length;

    return `
        <button
          type="button"
          class="subject-btn ${currentSubject === subject.name ? "active" : ""}"
          data-subject="${escapeHTML(subject.name)}">

          ${escapeHTML(subject.name)}
          (${count})

        </button>
      `;
  }).join("");

  subjectNavigation.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      const subjectName = button.dataset.subject;

      const firstQuestionIndex = questions.findIndex(
        (question) => question.subject === subjectName,
      );

      if (firstQuestionIndex === -1) {
        alert("Belum ada soal untuk subtes ini.");
        return;
      }

      currentQuestionIndex = firstQuestionIndex;

      currentSubject = subjectName;

      renderExam();
    });
  });
}

// ==========================================
// NAVIGASI NOMOR SOAL
// ==========================================

function renderQuestionNavigation() {
  questionNavigation.innerHTML = "";

  questions.forEach((question, index) => {
    const button = document.createElement("button");

    button.type = "button";

    button.className = "question-number";

    if (index === currentQuestionIndex) {
      button.classList.add("active");
    }

    if (answers[question.id]) {
      button.classList.add("answered");
    }

    button.textContent = index + 1;

    button.addEventListener("click", () => {
      currentQuestionIndex = index;

      currentSubject = question.subject;

      renderExam();
    });

    questionNavigation.appendChild(button);
  });

  const answered = getAnsweredCount();

  const percentage =
    questions.length > 0 ? (answered / questions.length) * 100 : 0;

  document.getElementById("answeredCount").textContent =
    `${answered} dari ${questions.length} soal dijawab`;

  document.getElementById("progressBar").style.width = `${percentage}%`;
}

// ==========================================
// TAMPILKAN SOAL
// ==========================================

function renderExam() {
  const question = questions[currentQuestionIndex];

  if (!question) {
    return;
  }

  currentSubject = question.subject;

  document.getElementById("currentSubject").textContent = question.subject;

  document.getElementById("questionPosition").textContent =
    `Soal ${currentQuestionIndex + 1} dari ${questions.length}`;

  questionTitle.textContent =
    question.title || `Soal ${currentQuestionIndex + 1}`;

  questionText.textContent = question.question_text;

  const questionOptions = options.filter(
    (option) => option.question_id === question.id,
  );

  optionContainer.innerHTML = "";

  questionOptions.forEach((option) => {
    const selected = answers[question.id] === option.id;

    const label = document.createElement("label");

    label.className = `option-label ${selected ? "selected" : ""}`;

    label.innerHTML = `
      <input
        type="radio"
        name="answer"
        value="${escapeHTML(option.id)}"
        ${selected ? "checked" : ""}
      >

      <span class="fw-bold">
        ${escapeHTML(option.option_label)}.
      </span>

      <span>
        ${escapeHTML(option.option_text)}
      </span>
    `;

    const radio = label.querySelector("input");

    radio.addEventListener("change", async () => {
      await selectAnswer(question.id, option.id);
    });

    optionContainer.appendChild(label);
  });

  document.getElementById("previousButton").disabled =
    currentQuestionIndex === 0;

  document.getElementById("nextButton").disabled =
    currentQuestionIndex === questions.length - 1;

  renderSubjectNavigation();

  renderQuestionNavigation();
}

// ==========================================
// SIMPAN JAWABAN
// ==========================================

async function selectAnswer(questionId, optionId) {
  if (isFinishing) {
    return;
  }

  const previousAnswer = answers[questionId];

  // Cegah pengiriman jawaban yang sama berulang kali.
  if (previousAnswer === optionId) {
    return;
  }

  savingCount++;

  try {
    const { data, error } = await supabaseClient.rpc("submit_test_answer", {
      p_session_id: tryoutSession.id,
      p_question_id: questionId,
      p_option_id: optionId,
    });

    if (error) {
      throw error;
    }

    if (!data || data.success === false) {
      throw new Error(data?.message || "Jawaban gagal disimpan.");
    }

    answers[questionId] = optionId;

    saveLocalAnswers();

    renderExam();
  } catch (error) {
    console.error(error);

    alert("Jawaban gagal disimpan: " + error.message);

    renderExam();
  } finally {
    savingCount--;

    if (finishRequested && savingCount === 0) {
      finishRequested = false;
      finishTryout(true);
    }
  }
}

// ==========================================
// TIMER
// ==========================================

function startTimer() {
  clearInterval(timerInterval);

  function updateTimer() {
    if (!examStartedAt) {
      return;
    }

    const startTime = new Date(examStartedAt).getTime();

    const elapsed = Math.floor((Date.now() - startTime) / 1000);

    const remaining = Math.max(0, getDurationSeconds() - elapsed);

    const hours = Math.floor(remaining / 3600);

    const minutes = Math.floor((remaining % 3600) / 60);

    const seconds = remaining % 60;

    const display =
      hours > 0
        ? `${String(hours).padStart(2, "0")}:` +
          `${String(minutes).padStart(2, "0")}:` +
          `${String(seconds).padStart(2, "0")}`
        : `${String(minutes).padStart(2, "0")}:` +
          `${String(seconds).padStart(2, "0")}`;

    timerElement.textContent = display;

    if (remaining <= 10 * 60) {
      timerElement.classList.add("warning");
    } else {
      timerElement.classList.remove("warning");
    }

    if (remaining <= 0) {
      clearInterval(timerInterval);

      finishTryout(true);
    }
  }

  updateTimer();

  timerInterval = setInterval(updateTimer, 1000);
}

// ==========================================
// PINDAH SOAL
// ==========================================

document.getElementById("previousButton").addEventListener("click", () => {
  if (currentQuestionIndex > 0) {
    currentQuestionIndex--;

    currentSubject = questions[currentQuestionIndex].subject;

    renderExam();
  }
});

document.getElementById("nextButton").addEventListener("click", () => {
  if (currentQuestionIndex < questions.length - 1) {
    currentQuestionIndex++;

    currentSubject = questions[currentQuestionIndex].subject;

    renderExam();
  }
});

// ==========================================
// KUMPULKAN TRYOUT
// ==========================================

async function finishTryout(autoSubmit = false) {
  if (isFinishing) {
    return;
  }

  if (savingCount > 0) {
    finishRequested = true;

    if (!autoSubmit) {
      alert(
        "Tunggu sampai penyimpanan jawaban selesai. " +
          "Tryout akan dikumpulkan setelah proses penyimpanan selesai.",
      );
    }

    return;
  }

  if (!autoSubmit) {
    const unanswered = questions.length - getAnsweredCount();

    const confirmation = confirm(
      `Kamu sudah menjawab ${getAnsweredCount()} soal.\n` +
        `${unanswered} soal belum dijawab.\n\n` +
        "Yakin ingin mengumpulkan jawaban?",
    );

    if (!confirmation) {
      return;
    }
  }

  isFinishing = true;

  finishButton.disabled = true;

  clearInterval(timerInterval);

  finishButton.textContent = "Menghitung hasil...";

  try {
    const { data, error } = await supabaseClient.rpc("finish_test", {
      p_session_id: tryoutSession.id,
    });

    if (error) {
      throw error;
    }

    if (!data || data.success === false) {
      throw new Error(data?.message || "Gagal menyelesaikan tryout.");
    }

    localStorage.removeItem(getStorageKey());

    await loadTryoutResult();
  } catch (error) {
    console.error(error);

    isFinishing = false;

    finishButton.disabled = false;

    finishButton.textContent = "Kumpulkan Jawaban";

    alert(error.message || "Terjadi kesalahan saat mengumpulkan tryout.");
  }
}

// ==========================================
// TAMPILKAN HASIL
// ==========================================

async function loadTryoutResult() {
  const { data, error } = await supabaseClient.rpc("get_tryout_result", {
    p_session_id: tryoutSession.id,
  });

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("Data hasil tryout belum tersedia.");
  }

  if (data.success === false) {
    throw new Error(data.message || "Hasil tryout tidak dapat ditampilkan.");
  }

  const overall = data.overall || {};
  const breakdown = data.breakdown || [];

  document.getElementById("resultScore").textContent = Number(
    overall.simulated_utbk_score || 0,
  ).toFixed(2);

  document.getElementById("resultCorrect").textContent =
    overall.correct_answers ?? 0;

  document.getElementById("resultWrong").textContent =
    overall.wrong_answers ?? 0;

  document.getElementById("resultUnanswered").textContent =
    overall.unanswered_questions ?? 0;

  document.getElementById("resultPercentage").textContent =
    Number(overall.percentage_score || 0).toFixed(2) + "%";

  const resultContainer = document.getElementById("subjectResults");

  if (breakdown.length === 0) {
    resultContainer.innerHTML = `
      <div class="alert alert-warning">
        Rincian hasil per subtes belum tersedia.
      </div>
    `;
  } else {
    resultContainer.innerHTML = breakdown
      .map((item) => {
        const percentage = Math.min(
          100,
          Math.max(0, Number(item.percentage || 0)),
        );

        return `
          <div class="border-bottom py-3">

            <div class="d-flex justify-content-between gap-2">
              <strong>
                ${escapeHTML(item.subject)}
              </strong>

              <strong>
                ${percentage.toFixed(2)}%
              </strong>
            </div>

            <div class="progress my-2" style="height: 8px;">
              <div
                class="progress-bar"
                style="width: ${percentage}%">
              </div>
            </div>

            <small class="muted">
              ${Number(item.correct || 0)} benar ·
              ${Number(item.wrong || 0)} salah ·
              ${Number(item.unanswered || 0)} kosong ·
              ${Number(item.total || 0)} soal
            </small>

          </div>
        `;
      })
      .join("");
  }

  showSection(resultSection);
}

// ==========================================
// EVENT BUTTON
// ==========================================

startButton.addEventListener("click", startTryout);

finishButton.addEventListener("click", () => {
  finishTryout(false);
});

// ==========================================
// LOGOUT
// ==========================================

document
  .getElementById("logoutButton")
  .addEventListener("click", async (event) => {
    event.preventDefault();

    const confirmation = confirm("Yakin ingin keluar dari akun?");

    if (!confirmation) {
      return;
    }

    await supabaseClient.auth.signOut();

    window.location.href = "student-login.html";
  });

// ==========================================
// INISIALISASI
// ==========================================

async function initializeTryout() {
  try {
    const isStudent = await checkStudent();

    if (!isStudent) {
      return;
    }

    await loadTryoutSession();
  } catch (error) {
    console.error("Inisialisasi tryout gagal:", error);

    showIntroMessage("danger", escapeHTML(error.message));

    setStartButton(
      '<i class="bi bi-exclamation-circle"></i> Gagal Memuat Tryout',
      true,
    );
  }
}

initializeTryout();
