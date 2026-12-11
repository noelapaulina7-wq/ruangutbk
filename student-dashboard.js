// ============================================
// RUANGUTBK - STUDENT DASHBOARD
// ============================================

// Elemen dashboard
const studentName = document.getElementById("studentName");
const welcomeTitle = document.getElementById("welcomeTitle");

const totalCourses = document.getElementById("totalCourses");
const totalEnrollments = document.getElementById("totalEnrollments");
const completedCourses = document.getElementById("completedCourses");
const questionAttempts = document.getElementById("questionAttempts");

const dashboardMessage = document.getElementById("dashboardMessage");

let currentStudentId = null;
let tryoutChartInstance = null;
let currentTarget = null;

// ============================================
// 1. PESAN DASHBOARD
// ============================================

function showDashboardMessage(message, type = "danger") {
  dashboardMessage.textContent = message;
  dashboardMessage.className = `alert alert-${type}`;
  dashboardMessage.style.display = "block";
}

function hideDashboardMessage() {
  dashboardMessage.style.display = "none";
}

// ============================================
// 2. MENGAMANKAN TEKS
// ============================================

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

// ============================================
// 3. MEMERIKSA LOGIN SISWA
// ============================================

async function getLoggedInStudent() {
  const { data: authData, error: authError } =
    await supabaseClient.auth.getUser();

  if (authError || !authData.user) {
    window.location.replace("student-login.html");
    return null;
  }

  const user = authData.user;

  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    await supabaseClient.auth.signOut();
    window.location.replace("student-login.html");
    return null;
  }

  if (profile.role !== "student") {
    await supabaseClient.auth.signOut();

    alert("Halaman ini hanya dapat diakses oleh siswa.");

    window.location.replace("student-login.html");
    return null;
  }

  return {
    user,
    profile,
  };
}

// ============================================
// 4. TARGET UTBK
// ============================================

function setupTargetForm() {
  const targetForm = document.getElementById("targetForm");
  const cancelButton = document.getElementById("cancelTargetButton");

  targetForm.addEventListener("submit", saveStudentTarget);

  cancelButton.addEventListener("click", function () {
    document.getElementById("targetFormContainer").style.display = "none";

    if (currentTarget) {
      renderTargetSummary(currentTarget);
    }
  });
}

// Menampilkan ringkasan target
function renderTargetSummary(target) {
  const summary = document.getElementById("targetSummary");

  if (!target) {
    summary.innerHTML = `
      <div class="target-empty">
        <div class="d-flex flex-column flex-md-row
                    justify-content-between align-items-md-center gap-3">

          <div>
            <h6 class="fw-bold text-dark mb-2">
              Kamu belum memiliki target UTBK
            </h6>

            <p class="mb-0">
              Tentukan skor, universitas, dan program studi
              yang ingin kamu capai.
            </p>
          </div>

          <button
            type="button"
            class="primary-button"
            id="addTargetButton"
          >
            <i class="bi bi-plus-circle me-1"></i>
            Atur Target
          </button>

        </div>
      </div>
    `;

    document
      .getElementById("addTargetButton")
      .addEventListener("click", showTargetForm);

    return;
  }

  const score =
    target.target_score !== null ? Number(target.target_score) : null;

  summary.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between
                align-items-start gap-3">

      <div>
        <span class="text-secondary small">
          Target skor UTBK
        </span>

        <div class="target-score">
          ${score !== null ? escapeHTML(score) : "-"}
        </div>

        <div class="target-detail">
          <div>
            <i class="bi bi-building me-2"></i>
            ${escapeHTML(target.campus_name || "Universitas belum ditentukan")}
          </div>

          <div>
            <i class="bi bi-mortarboard me-2"></i>
            ${escapeHTML(target.program_name || "Program studi belum ditentukan")}
          </div>
        </div>
      </div>

      <button
        type="button"
        class="secondary-button"
        id="editTargetButton"
      >
        <i class="bi bi-pencil-square me-1"></i>
        Edit Target
      </button>

    </div>
  `;

  document
    .getElementById("editTargetButton")
    .addEventListener("click", showTargetForm);
}

// Membuka form target
function showTargetForm() {
  const container = document.getElementById("targetFormContainer");

  container.style.display = "block";

  if (currentTarget) {
    document.getElementById("targetScore").value =
      currentTarget.target_score ?? "";

    document.getElementById("targetCampus").value =
      currentTarget.campus_name ?? "";

    document.getElementById("targetProgram").value =
      currentTarget.program_name ?? "";
  }

  container.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
}

// Mengambil target dari Supabase
async function loadStudentTarget() {
  const { data, error } = await supabaseClient
    .from("student_targets")
    .select("target_score, campus_name, program_name")
    .eq("student_id", currentStudentId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  currentTarget = data;

  renderTargetSummary(data);

  document.getElementById("targetFormContainer").style.display = "none";

  document.getElementById("chartTargetScore").textContent =
    data && data.target_score !== null
      ? Number(data.target_score).toLocaleString("id-ID")
      : "-";

  return data;
}

// Menyimpan target UTBK
async function saveStudentTarget(event) {
  event.preventDefault();

  const button = document.getElementById("saveTargetButton");

  const scoreInput = document.getElementById("targetScore").value.trim();

  const campus = document.getElementById("targetCampus").value.trim();

  const program = document.getElementById("targetProgram").value.trim();

  let score = null;

  if (scoreInput !== "") {
    score = Number(scoreInput);

    if (!Number.isFinite(score) || score < 0 || score > 1000) {
      showDashboardMessage("Target skor harus berada di antara 0 sampai 1000.");
      return;
    }
  }

  if (!scoreInput && !campus && !program) {
    showDashboardMessage("Isi setidaknya satu informasi target UTBK.");
    return;
  }

  button.disabled = true;
  button.textContent = "Menyimpan...";

  try {
    const targetData = {
      student_id: currentStudentId,
      target_score: score,
      campus_name: campus || null,
      program_name: program || null,
      updated_at: new Date().toISOString(),
    };

    let saveError;

    if (currentTarget) {
      const { error } = await supabaseClient
        .from("student_targets")
        .update(targetData)
        .eq("student_id", currentStudentId);

      saveError = error;
    } else {
      const { error } = await supabaseClient
        .from("student_targets")
        .insert(targetData);

      saveError = error;
    }

    if (saveError) {
      throw saveError;
    }

    await loadStudentTarget();
    await loadTryoutResults();

    document.getElementById("targetFormContainer").style.display = "none";

    showDashboardMessage("Target UTBK berhasil disimpan!", "success");
  } catch (error) {
    console.error("Gagal menyimpan target:", error);

    showDashboardMessage(error.message || "Gagal menyimpan target UTBK.");
  } finally {
    button.disabled = false;

    button.innerHTML = `
      <i class="bi bi-check2-circle me-1"></i>
      Simpan Target
    `;
  }
}

// ============================================
// 5. STATISTIK MATERI DAN PROGRES
// ============================================

// ============================================
// 5. STATISTIK MATERI DAN PROGRES
// ============================================

async function loadLearningProgress(courses, enrollments) {
  // Hanya kelas yang diikuti siswa
  const activeEnrollments = enrollments.filter(
    (item) => item.status === "active" || item.status === "completed",
  );

  const enrolledCourseIds = activeEnrollments.map((item) => item.course_id);

  let totalLessons = 0;
  let completedLessonCount = 0;

  // Mengambil seluruh submateri aktif dari kelas yang diikuti
  if (enrolledCourseIds.length > 0) {
    const { count, error } = await supabaseClient
      .from("lessons")
      .select("id", {
        count: "exact",
        head: true,
      })
      .in("course_id", enrolledCourseIds)
      .eq("is_active", true);

    if (error) throw error;

    totalLessons = count || 0;
  }

  // Mengambil ID submateri aktif dari kelas yang diikuti
  let enrolledLessonIds = [];

  if (enrolledCourseIds.length > 0) {
    const { data, error } = await supabaseClient
      .from("lessons")
      .select("id")
      .in("course_id", enrolledCourseIds)
      .eq("is_active", true);

    if (error) throw error;

    enrolledLessonIds = (data || []).map((lesson) => lesson.id);
  }

  // Menghitung submateri yang benar-benar selesai oleh siswa
  if (enrolledLessonIds.length > 0) {
    const { count, error } = await supabaseClient
      .from("lesson_progress")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("student_id", currentStudentId)
      .in("lesson_id", enrolledLessonIds);

    if (error) throw error;

    completedLessonCount = count || 0;
  }

  // Statistik kelas
  totalCourses.textContent = courses.length;
  totalEnrollments.textContent = activeEnrollments.length;
  completedCourses.textContent = completedLessonCount;

  // Persentase progres belajar
  const lessonPercentage =
    totalLessons > 0
      ? Math.min(100, Math.round((completedLessonCount / totalLessons) * 100))
      : 0;

  document.getElementById("lessonProgressText").textContent =
    `${lessonPercentage}%`;

  document.getElementById("lessonProgressDetail").textContent =
    `${completedLessonCount} dari ${totalLessons} submateri selesai`;

  const lessonBar = document.getElementById("lessonProgressBar");

  lessonBar.style.width = `${lessonPercentage}%`;
  lessonBar.setAttribute("aria-valuenow", lessonPercentage);

  return {
    totalLessons,
    completedLessonCount,
  };
}

// ============================================
// 6. STATISTIK SOAL DAN HASIL TRYOUT
// ============================================

async function loadTryoutResults() {
  const { data, error } = await supabaseClient.rpc(
    "get_student_dashboard_stats",
  );

  if (error) {
    throw error;
  }

  const stats = data || {};

  const attempts = Number(stats.question_attempts || 0);

  questionAttempts.textContent = attempts.toLocaleString("id-ID");

  document.getElementById("questionProgressText").textContent =
    `${attempts.toLocaleString("id-ID")} soal`;

  document.getElementById("questionProgressDetail").textContent =
    "Total soal yang sudah dijawab, termasuk latihan dan tryout.";

  // Indikator aktivitas visual, dengan skala tampilan 100 soal
  const activityPercentage = Math.min(attempts, 100);

  const questionBar = document.getElementById("questionProgressBar");

  questionBar.style.width = `${activityPercentage}%`;
  questionBar.setAttribute("aria-valuenow", activityPercentage);

  // Mengambil hasil tryout
  const tryoutResults = stats.tryout_results || [];

  renderTryoutChart(tryoutResults);
}

// ============================================
// 7. GRAFIK HASIL TRYOUT
// ============================================

function renderTryoutChart(results) {
  const canvas = document.getElementById("tryoutChart");
  const emptyState = document.getElementById("tryoutEmptyState");

  const targetScore =
    currentTarget?.target_score !== null &&
    currentTarget?.target_score !== undefined
      ? Number(currentTarget.target_score)
      : null;

  const validResults = results.filter(
    (item) =>
      item.simulated_utbk_score !== null &&
      item.simulated_utbk_score !== undefined,
  );

  if (validResults.length === 0) {
    emptyState.style.display = "block";
    canvas.style.display = "none";

    document.getElementById("latestTryoutScore").textContent = "-";

    if (tryoutChartInstance) {
      tryoutChartInstance.destroy();
      tryoutChartInstance = null;
    }

    return;
  }

  emptyState.style.display = "none";
  canvas.style.display = "block";

  const labels = validResults.map((item, index) => {
    const date = new Date(item.completed_at);

    return `Tryout ${index + 1} (${date.toLocaleDateString("id-ID")})`;
  });

  const scores = validResults.map((item) => Number(item.simulated_utbk_score));

  const targetLine =
    targetScore !== null ? validResults.map(() => targetScore) : [];

  const latestScore = scores[scores.length - 1];

  document.getElementById("latestTryoutScore").textContent =
    latestScore.toLocaleString("id-ID", {
      maximumFractionDigits: 2,
    });

  if (tryoutChartInstance) {
    tryoutChartInstance.destroy();
  }

  const datasets = [
    {
      label: "Skor Tryout",
      data: scores,
      borderColor: "#2563eb",
      backgroundColor: "rgba(37, 99, 235, 0.12)",
      borderWidth: 3,
      pointRadius: 5,
      pointHoverRadius: 7,
      tension: 0.3,
      fill: true,
    },
  ];

  if (targetScore !== null) {
    datasets.push({
      label: "Target Skor",
      data: targetLine,
      borderColor: "#f59e0b",
      borderWidth: 2,
      borderDash: [7, 5],
      pointRadius: 0,
      tension: 0,
      fill: false,
    });
  }

  tryoutChartInstance = new Chart(canvas, {
    type: "line",

    data: {
      labels,
      datasets,
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      interaction: {
        intersect: false,
        mode: "index",
      },

      plugins: {
        legend: {
          position: "bottom",
        },

        tooltip: {
          callbacks: {
            label: function (context) {
              return `${context.dataset.label}: ${context.parsed.y}`;
            },
          },
        },
      },

      scales: {
        y: {
          min: 0,
          max: 1000,
          ticks: {
            stepSize: 200,
          },
          title: {
            display: true,
            text: "Skor",
          },
        },

        x: {
          title: {
            display: true,
            text: "Riwayat Tryout",
          },
        },
      },
    },
  });
}

// ============================================
// 8. MEMUAT DASHBOARD
// ============================================

async function loadStudentDashboard() {
  try {
    hideDashboardMessage();

    const student = await getLoggedInStudent();

    if (!student) {
      return;
    }

    const user = student.user;
    const profile = student.profile;

    currentStudentId = user.id;

    // Nama siswa
    const name = profile.full_name || "Siswa";

    studentName.textContent = name;
    welcomeTitle.textContent = `Halo, ${name}! 👋`;

    // Mengambil materi aktif untuk statistik dashboard
    const { data: courses, error: coursesError } = await supabaseClient
      .from("courses")
      .select("id, title, description, category")
      .eq("is_active", true)
      .order("created_at", {
        ascending: false,
      });

    if (coursesError) {
      throw coursesError;
    }

    // Mengambil pendaftaran materi siswa untuk statistik progres
    const { data: enrollments, error: enrollmentError } = await supabaseClient
      .from("enrollments")
      .select("course_id, status")
      .eq("student_id", user.id);

    if (enrollmentError) {
      throw enrollmentError;
    }

    const courseData = courses || [];
    const enrollmentData = enrollments || [];

    // Statistik materi dan progres
    await loadLearningProgress(courseData, enrollmentData);

    // Target UTBK
    await loadStudentTarget();

    // Statistik soal dan grafik tryout
    await loadTryoutResults();
  } catch (error) {
    console.error("Dashboard siswa error:", error);

    showDashboardMessage(
      error.message || "Gagal memuat dashboard. Silakan refresh halaman.",
    );
  }
}

// ============================================
// 9. LOGOUT SISWA
// ============================================

document
  .getElementById("logoutButton")
  .addEventListener("click", async function () {
    const confirmed = confirm("Apakah kamu yakin ingin keluar dari akun?");

    if (!confirmed) {
      return;
    }

    this.disabled = true;
    this.textContent = "Memproses...";

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      console.error("Logout error:", error);

      showDashboardMessage("Gagal keluar dari akun. Silakan coba lagi.");

      this.disabled = false;

      this.innerHTML = `
        <i class="bi bi-box-arrow-left"></i>
        Keluar
      `;

      return;
    }

    window.location.replace("student-login.html");
  });

// ============================================
// 10. SIDEBAR MOBILE
// ============================================

document
  .getElementById("mobileMenuButton")
  .addEventListener("click", function () {
    document.getElementById("sidebar").classList.toggle("show");
  });

document.querySelectorAll(".sidebar-menu a").forEach((link) => {
  link.addEventListener("click", function () {
    document.querySelectorAll(".sidebar-menu a").forEach((item) => {
      item.classList.remove("active");
    });

    this.classList.add("active");

    document.getElementById("sidebar").classList.remove("show");
  });
});

// ============================================
// 11. JALANKAN DASHBOARD
// ============================================

setupTargetForm();
loadStudentDashboard();
