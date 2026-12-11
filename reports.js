// ==========================================
// RUANGUTBK - ADMIN REPORTS
// ==========================================

let reportData = [];
let filteredReports = [];
let reportCurrentPage = 1;

const reportRowsPerPage = 10;

// ==========================================
// FORMAT ANGKA
// ==========================================

function formatReportNumber(value, decimals = 0) {
  return Number(value || 0).toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

// ==========================================
// FORMAT TANGGAL
// ==========================================

function formatReportDate(date) {
  if (!date) return "-";

  return new Date(date).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ==========================================
// ESCAPE HTML
// ==========================================

function escapeReportHTML(value) {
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

// ==========================================
// MEMUAT DATA LAPORAN
// ==========================================

async function loadReports() {
  const tbody = document.getElementById("reportTableBody");

  tbody.innerHTML = `
        <tr>
            <td colspan="10" class="text-center py-4">
                <div class="spinner-border spinner-border-sm text-primary"></div>
                Memuat laporan...
            </td>
        </tr>
    `;

  try {
    const { data, error } = await supabaseClient
      .from("test_results")
      .select(
        `
                id,
                student_id,
                session_id,
                total_questions,
                correct_answers,
                wrong_answers,
                unanswered_questions,
                score,
                percentage_score,
                simulated_utbk_score,
                started_at,
                completed_at,
                profiles!test_results_student_id_fkey (
                    full_name,
                    email
                ),
                test_sessions!test_results_session_id_fkey (
                    id,
                    title,
                    test_type
                )
            `,
      )
      .not("completed_at", "is", null)
      .order("completed_at", {
        ascending: false,
      });

    if (error) throw error;

    reportData = data || [];

    await loadReportSessionFilter();

    updateReportStatistics();

    applyReportFilter();

    console.log("Laporan berhasil dimuat:", reportData.length);
  } catch (error) {
    console.error("Gagal memuat laporan:", error);

    tbody.innerHTML = `
            <tr>
                <td colspan="10" class="text-center text-danger py-4">
                    Gagal memuat laporan:
                    ${escapeReportHTML(error.message)}
                </td>
            </tr>
        `;
  }
}

// ==========================================
// FILTER PAKET TRYOUT
// ==========================================

async function loadReportSessionFilter() {
  const select = document.getElementById("sessionFilter");

  const { data, error } = await supabaseClient
    .from("test_sessions")
    .select("id, title")
    .eq("test_type", "tryout")
    .order("created_at", {
      ascending: false,
    });

  if (error) throw error;

  select.innerHTML = `
        <option value="">Semua Paket Tryout</option>
    `;

  (data || []).forEach((session) => {
    const option = document.createElement("option");

    option.value = session.id;
    option.textContent = session.title;

    select.appendChild(option);
  });
}

// ==========================================
// STATISTIK LAPORAN
// ==========================================

function updateReportStatistics() {
  const participants = new Set(reportData.map((item) => item.student_id));

  const totalAttempts = reportData.length;

  const averagePercentage = totalAttempts
    ? reportData.reduce(
        (total, item) => total + Number(item.percentage_score || 0),
        0,
      ) / totalAttempts
    : 0;

  const averageUtbk = totalAttempts
    ? reportData.reduce(
        (total, item) => total + Number(item.simulated_utbk_score || 0),
        0,
      ) / totalAttempts
    : 0;

  document.getElementById("totalParticipants").textContent = formatReportNumber(
    participants.size,
  );

  document.getElementById("totalAttempts").textContent =
    formatReportNumber(totalAttempts);

  document.getElementById("averageScore").textContent =
    `${formatReportNumber(averagePercentage, 2)}%`;

  document.getElementById("averageUtbkScore").textContent = formatReportNumber(
    averageUtbk,
    2,
  );
}

// ==========================================
// FILTER LAPORAN
// ==========================================

function applyReportFilter() {
  const sessionId = document.getElementById("sessionFilter").value;

  const keyword = document
    .getElementById("searchStudent")
    .value.toLowerCase()
    .trim();

  filteredReports = reportData.filter((item) => {
    const studentName = item.profiles?.full_name || "";
    const studentEmail = item.profiles?.email || "";

    const matchesSession = !sessionId || item.session_id === sessionId;

    const matchesKeyword =
      studentName.toLowerCase().includes(keyword) ||
      studentEmail.toLowerCase().includes(keyword);

    return matchesSession && matchesKeyword;
  });

  reportCurrentPage = 1;

  renderReportTable();
}

// ==========================================
// TABEL LAPORAN
// ==========================================

function renderReportTable() {
  const tbody = document.getElementById("reportTableBody");

  if (!filteredReports.length) {
    tbody.innerHTML = `
            <tr>
                <td colspan="10" class="text-center py-4 text-muted">
                    Belum ada hasil tryout yang ditemukan.
                </td>
            </tr>
        `;

    document.getElementById("reportPagination").innerHTML = "";

    return;
  }

  const startIndex = (reportCurrentPage - 1) * reportRowsPerPage;

  const pageData = filteredReports.slice(
    startIndex,
    startIndex + reportRowsPerPage,
  );

  tbody.innerHTML = pageData
    .map((item, index) => {
      const student = item.profiles || {};
      const session = item.test_sessions || {};

      return `
            <tr>

                <td>${startIndex + index + 1}</td>

                <td>
                    <strong>
                        ${escapeReportHTML(student.full_name || "Nama tidak tersedia")}
                    </strong>

                    <br>

                    <small class="text-muted">
                        ${escapeReportHTML(student.email || "-")}
                    </small>
                </td>

                <td>
                    ${escapeReportHTML(session.title || "-")}
                </td>

                <td class="text-success fw-semibold">
                    ${item.correct_answers ?? 0}
                </td>

                <td class="text-danger fw-semibold">
                    ${item.wrong_answers ?? 0}
                </td>

                <td>
                    ${item.unanswered_questions ?? 0}
                </td>

                <td>
                    <strong>
                        ${formatReportNumber(item.percentage_score, 2)}%
                    </strong>
                </td>

                <td>
                    <strong>
                        ${formatReportNumber(item.simulated_utbk_score, 2)}
                    </strong>
                </td>

                <td>
                    <small>
                        ${formatReportDate(item.completed_at)}
                    </small>
                </td>

                <td>
                    <button
                        class="btn btn-sm btn-outline-primary"
                        onclick="showReportDetail('${item.id}')"
                        title="Lihat detail"
                    >
                        <i class="bi bi-eye"></i>
                    </button>
                </td>

            </tr>
        `;
    })
    .join("");

  renderReportPagination();
}

// ==========================================
// PAGINATION
// ==========================================

function renderReportPagination() {
  const container = document.getElementById("reportPagination");

  const totalPages = Math.ceil(filteredReports.length / reportRowsPerPage);

  if (totalPages <= 1) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = `
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">

            <small class="text-muted">
                Menampilkan
                ${(reportCurrentPage - 1) * reportRowsPerPage + 1}
                -
                ${Math.min(reportCurrentPage * reportRowsPerPage, filteredReports.length)}
                dari ${filteredReports.length} data
            </small>

            <div class="btn-group">

                <button
                    class="btn btn-sm btn-outline-secondary"
                    onclick="changeReportPage(${reportCurrentPage - 1})"
                    ${reportCurrentPage === 1 ? "disabled" : ""}
                >
                    Sebelumnya
                </button>

                <button class="btn btn-sm btn-outline-primary" disabled>
                    ${reportCurrentPage} / ${totalPages}
                </button>

                <button
                    class="btn btn-sm btn-outline-secondary"
                    onclick="changeReportPage(${reportCurrentPage + 1})"
                    ${reportCurrentPage === totalPages ? "disabled" : ""}
                >
                    Berikutnya
                </button>

            </div>

        </div>
    `;
}

function changeReportPage(page) {
  reportCurrentPage = page;

  renderReportTable();
}

// ==========================================
// DETAIL HASIL TRYOUT
// ==========================================

async function showReportDetail(resultId) {
  const result = reportData.find((item) => item.id === resultId);

  if (!result) return;

  const student = result.profiles || {};
  const session = result.test_sessions || {};

  document.getElementById("detailStudentName").textContent =
    student.full_name || "Siswa";

  const content = document.getElementById("reportDetailContent");

  content.innerHTML = `
        <div class="text-center py-4">
            <div class="spinner-border text-primary"></div>
            <p class="mt-2">Memuat detail hasil...</p>
        </div>
    `;

  const modal = bootstrap.Modal.getOrCreateInstance(
    document.getElementById("reportDetailModal"),
  );

  modal.show();

  try {
    const { data: answers, error } = await supabaseClient
      .from("test_answers")
      .select(
        `
                question_id,
                selected_option_id,
                is_correct,
                answered_at,
                questions (
                    title,
                    subject,
                    question_text
                )
            `,
      )
      .eq("student_id", result.student_id)
      .eq("session_id", result.session_id);

    if (error) throw error;

    const subjectStats = {};

    (answers || []).forEach((answer) => {
      const subject = answer.questions?.subject || "Lainnya";

      if (!subjectStats[subject]) {
        subjectStats[subject] = {
          correct: 0,
          wrong: 0,
          unanswered: 0,
        };
      }

      if (answer.is_correct === true) {
        subjectStats[subject].correct++;
      } else if (answer.selected_option_id) {
        subjectStats[subject].wrong++;
      } else {
        subjectStats[subject].unanswered++;
      }
    });

    const subjectOrder = [
      "Penalaran Umum",
      "Pengetahuan dan Pemahaman Umum",
      "Pemahaman Bacaan dan Menulis",
      "Pengetahuan Kuantitatif",
      "Literasi Bahasa Indonesia",
      "Literasi Bahasa Inggris",
      "Penalaran Matematika",
    ];

    const subjectRows = subjectOrder
      .map((subject) => {
        const stats = subjectStats[subject] || {
          correct: 0,
          wrong: 0,
          unanswered: 0,
        };

        return `
                <tr>
                    <td>${escapeReportHTML(subject)}</td>

                    <td class="text-success">
                        ${stats.correct}
                    </td>

                    <td class="text-danger">
                        ${stats.wrong}
                    </td>

                    <td>
                        ${stats.unanswered}
                    </td>

                    <td>
                        ${stats.correct + stats.wrong}
                    </td>
                </tr>
            `;
      })
      .join("");

    content.innerHTML = `

            <div class="mb-4">

                <h6 class="fw-bold">
                    ${escapeReportHTML(session.title || "Paket Tryout")}
                </h6>

                <p class="text-muted mb-1">
                    ${escapeReportHTML(student.email || "-")}
                </p>

                <small class="text-muted">
                    Selesai: ${formatReportDate(result.completed_at)}
                </small>

            </div>

            <div class="row g-3 mb-4">

                <div class="col-6 col-md-3">
                    <div class="p-3 bg-light rounded">
                        <small>Total Soal</small>
                        <h4>${result.total_questions}</h4>
                    </div>
                </div>

                <div class="col-6 col-md-3">
                    <div class="p-3 bg-light rounded">
                        <small>Benar</small>
                        <h4 class="text-success">${result.correct_answers}</h4>
                    </div>
                </div>

                <div class="col-6 col-md-3">
                    <div class="p-3 bg-light rounded">
                        <small>Salah</small>
                        <h4 class="text-danger">${result.wrong_answers}</h4>
                    </div>
                </div>

                <div class="col-6 col-md-3">
                    <div class="p-3 bg-light rounded">
                        <small>Kosong</small>
                        <h4>${result.unanswered_questions}</h4>
                    </div>
                </div>

            </div>

            <div class="row g-3 mb-4">

                <div class="col-md-6">
                    <div class="p-3 border rounded">
                        <small class="text-muted">Persentase Nilai</small>
                        <h3>
                            ${formatReportNumber(result.percentage_score, 2)}%
                        </h3>
                    </div>
                </div>

                <div class="col-md-6">
                    <div class="p-3 border rounded">
                        <small class="text-muted">Skor Simulasi UTBK</small>
                        <h3>
                            ${formatReportNumber(result.simulated_utbk_score, 2)}
                        </h3>
                    </div>
                </div>

            </div>

            <h6 class="fw-bold mb-3">
                Rincian Hasil per Subtes
            </h6>

            <div class="table-responsive">

                <table class="table table-bordered align-middle">

                    <thead>
                        <tr>
                            <th>Subtes</th>
                            <th>Benar</th>
                            <th>Salah</th>
                            <th>Kosong</th>
                            <th>Terjawab</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${subjectRows}
                    </tbody>

                </table>

            </div>

            <p class="text-muted small mt-3">
                * Skor simulasi UTBK merupakan estimasi berdasarkan
                perhitungan sistem RuangUTBK, bukan skor resmi SNBT.
            </p>

        `;
  } catch (error) {
    console.error("Gagal memuat detail:", error);

    content.innerHTML = `
            <div class="alert alert-danger">
                Gagal memuat detail hasil:
                ${escapeReportHTML(error.message)}
            </div>
        `;
  }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  loadReports();

  document
    .getElementById("sessionFilter")
    .addEventListener("change", applyReportFilter);

  document
    .getElementById("searchStudent")
    .addEventListener("input", applyReportFilter);

  document
    .getElementById("refreshReport")
    .addEventListener("click", loadReports);
});
