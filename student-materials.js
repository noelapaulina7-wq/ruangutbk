const materialsList = document.getElementById("materialsList");
const studentName = document.getElementById("studentName");
const pageMessage = document.getElementById("pageMessage");

let currentStudent = null;
let completedCourseIds = [];

const subjects = [
  "Penalaran Umum",
  "Pengetahuan dan Pemahaman Umum",
  "Pemahaman Bacaan dan Menulis",
  "Pengetahuan Kuantitatif",
  "Literasi Bahasa Indonesia",
  "Literasi Bahasa Inggris",
  "Penalaran Matematika",
];

/* =====================================================
   FUNGSI UMUM
===================================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (char) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    }[char];
  });
}

function showMessage(message, type = "danger") {
  pageMessage.textContent = message;
  pageMessage.className = `alert alert-${type}`;
  pageMessage.style.display = "block";
}

function hideMessage() {
  pageMessage.style.display = "none";
}

/* =====================================================
   MENGAMBIL ID VIDEO YOUTUBE
===================================================== */

function getYouTubeVideoId(url) {
  if (!url) return null;

  try {
    const parsedURL = new URL(url);
    const hostname = parsedURL.hostname.replace("www.", "");

    if (hostname === "youtu.be") {
      return parsedURL.pathname.split("/")[1] || null;
    }

    if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      if (parsedURL.pathname === "/watch") {
        return parsedURL.searchParams.get("v");
      }

      const pathParts = parsedURL.pathname.split("/");

      if (["embed", "shorts", "live"].includes(pathParts[1])) {
        return pathParts[2] || null;
      }
    }

    return null;
  } catch (error) {
    return null;
  }
}

/* =====================================================
   FORMAT RINGKASAN MATERI
===================================================== */

function formatSummary(summary) {
  if (!summary || !String(summary).trim()) {
    return `
            <p class="mb-0">
                Ringkasan materi belum tersedia.
            </p>
        `;
  }

  const lines = String(summary)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n");

  let html = "";
  let paragraph = [];
  let listItems = [];
  let listType = null;

  function flushParagraph() {
    if (paragraph.length === 0) return;

    html += `
            <p>${paragraph.map(escapeHTML).join("<br>")}</p>
        `;

    paragraph = [];
  }

  function flushList() {
    if (listItems.length === 0) return;

    const tag = listType === "number" ? "ol" : "ul";

    html += `
            <${tag}>
                ${listItems
                  .map(
                    (item) => `
                    <li>${escapeHTML(item)}</li>
                `,
                  )
                  .join("")}
            </${tag}>
        `;

    listItems = [];
    listType = null;
  }

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    const numberMatch = line.match(/^\d+[.)]\s+(.+)$/);

    if (bulletMatch || numberMatch) {
      flushParagraph();

      const newListType = numberMatch ? "number" : "bullet";

      if (listType && listType !== newListType) {
        flushList();
      }

      listType = newListType;

      listItems.push(bulletMatch ? bulletMatch[1] : numberMatch[1]);

      return;
    }

    flushList();
    paragraph.push(line);
  });

  flushParagraph();
  flushList();

  return html;
}

/* =====================================================
   AUTENTIKASI SISWA
===================================================== */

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

/* =====================================================
   TAMPILAN KOSONG
===================================================== */

function renderEmptyState(title, description) {
  materialsList.innerHTML = `
        <div class="empty-state">
            <i class="bi bi-journal-x"></i>
            <h6>${escapeHTML(title)}</h6>
            <p>${escapeHTML(description)}</p>
        </div>
    `;
}

/* =====================================================
   MEMUAT MATERI DARI SUPABASE
===================================================== */

async function loadMaterials() {
  hideMessage();

  materialsList.innerHTML = `
        <div class="empty-state">
            <i class="bi bi-arrow-repeat"></i>
            <h6>Memuat materi...</h6>
            <p>Sedang mengambil data dari RuangUTBK.</p>
        </div>
    `;

  try {
    // Mengambil semua materi yang sudah dipublikasikan admin.
    // Siswa tidak perlu mendaftar kelas terlebih dahulu.

    const { data: courses, error: courseError } = await supabaseClient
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
      .order("created_at", { ascending: false });

    if (courseError) {
      throw courseError;
    }

    if (!courses || courses.length === 0) {
      renderEmptyState(
        "Belum ada materi belajar",
        "Admin belum menerbitkan materi pembelajaran.",
      );
      return;
    }

    // Mengambil progres belajar siswa yang sedang login.

    const { data: progress, error: progressError } = await supabaseClient
      .from("course_progress")
      .select("course_id")
      .eq("student_id", currentStudent.id);

    if (progressError) {
      console.warn(
        "Progres belajar belum dapat dimuat:",
        progressError.message,
      );

      completedCourseIds = [];
    } else {
      completedCourseIds = [
        ...new Set((progress || []).map((item) => item.course_id)),
      ];
    }

    renderCourses(courses);
  } catch (error) {
    console.error("Gagal memuat materi:", error);

    renderEmptyState(
      "Materi gagal dimuat",
      "Terjadi kendala saat mengambil data materi.",
    );

    showMessage("Gagal mengambil data materi: " + error.message);
  }
}

/* =====================================================
   MENAMPILKAN MATERI BERDASARKAN SUBTES
===================================================== */

function renderCourses(courses) {
  if (!courses || courses.length === 0) {
    renderEmptyState("Belum ada materi", "Materi belajar belum tersedia.");
    return;
  }

  const groupedCourses = {};

  subjects.forEach((subject) => {
    groupedCourses[subject] = [];
  });

  groupedCourses["Materi Lainnya"] = [];

  courses.forEach((course) => {
    const category = course.category || "Materi Lainnya";

    if (groupedCourses[category]) {
      groupedCourses[category].push(course);
    } else {
      groupedCourses["Materi Lainnya"].push(course);
    }
  });

  const subjectIcons = {
    "Penalaran Umum": "bi-lightbulb",
    "Pengetahuan dan Pemahaman Umum": "bi-globe",
    "Pemahaman Bacaan dan Menulis": "bi-book",
    "Pengetahuan Kuantitatif": "bi-calculator",
    "Literasi Bahasa Indonesia": "bi-journal-text",
    "Literasi Bahasa Inggris": "bi-translate",
    "Penalaran Matematika": "bi-graph-up",
    "Materi Lainnya": "bi-collection",
  };

  let pageHTML = "";

  Object.entries(groupedCourses).forEach(([subject, items]) => {
    if (items.length === 0) return;

    const icon = subjectIcons[subject] || "bi-journal-bookmark";

    pageHTML += `
            <section class="subject-section">

                <div class="subject-heading">
                    <i class="bi ${icon}"></i>
                    <h5>${escapeHTML(subject)}</h5>
                </div>

                ${items.map((course) => renderCourseCard(course)).join("")}

            </section>
        `;
  });

  materialsList.innerHTML = pageHTML;
}

/* =====================================================
   KARTU MATERI VIDEO
===================================================== */

function renderCourseCard(course) {
  const isCompleted = completedCourseIds.includes(course.id);

  const videoId = getYouTubeVideoId(course.video_url);

  const instructorName = course.instructors?.name || "Pengajar RuangUTBK";

  const videoHTML = videoId
    ? `
            <div class="video-wrapper">
                <iframe
                    src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}"
                    title="${escapeHTML(course.title)}"
                    loading="lazy"
                    referrerpolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowfullscreen>
                </iframe>
            </div>
        `
    : `
            <div class="empty-state mb-3">
                <i class="bi bi-camera-video"></i>
                <h6>Video belum tersedia</h6>
                <p>Admin belum menambahkan tautan video yang valid.</p>
            </div>
        `;

  return `
        <div class="course-card">

            <div class="course-header">

                <div class="course-icon">
                    <i class="bi bi-play-circle"></i>
                </div>

                <div class="flex-grow-1">

                    <span class="course-category">
                        ${escapeHTML(course.topic || course.category || "Materi UTBK")}
                    </span>

                    <h5>${escapeHTML(course.title)}</h5>

                    <p class="course-description">
                        ${escapeHTML(
                          course.description ||
                            "Materi pembelajaran persiapan UTBK-SNBT.",
                        )}
                    </p>

                </div>

            </div>

            <div class="instructor-info">
                <i class="bi bi-person-circle"></i>
                <span>Pengajar: ${escapeHTML(instructorName)}</span>
            </div>

            ${videoHTML}

            <div class="lesson-summary">

                <h6>
                    <i class="bi bi-journal-text"></i>
                    Ringkasan Materi
                </h6>

                <div class="summary-content">
                    ${formatSummary(course.summary)}
                </div>

            </div>

            <div class="lesson-footer">

                <span class="lesson-status ${isCompleted ? "completed" : ""}">
                    ${
                      isCompleted
                        ? '<i class="bi bi-check-circle-fill"></i> Sudah dipelajari'
                        : '<i class="bi bi-circle"></i> Belum selesai'
                    }
                </span>

                <button
                    type="button"
                    class="complete-button"
                    data-action="complete"
                    data-course-id="${escapeHTML(course.id)}"
                    ${isCompleted ? "disabled" : ""}>

                    ${
                      isCompleted
                        ? '<i class="bi bi-check-lg"></i> Selesai'
                        : '<i class="bi bi-check-circle"></i> Tandai Selesai'
                    }

                </button>

            </div>

        </div>
    `;
}

/* =====================================================
   MENANDAI MATERI SELESAI
===================================================== */

materialsList.addEventListener("click", async function (event) {
  const button = event.target.closest('button[data-action="complete"]');

  if (!button || button.disabled) return;

  const courseId = button.dataset.courseId;

  await completeCourse(courseId, button);
});

async function completeCourse(courseId, button) {
  if (!currentStudent) return;

  button.disabled = true;
  button.textContent = "Menyimpan...";

  try {
    const { error } = await supabaseClient.from("course_progress").upsert(
      {
        student_id: currentStudent.id,
        course_id: courseId,
      },
      {
        onConflict: "student_id,course_id",
        ignoreDuplicates: true,
      },
    );

    if (error) {
      throw error;
    }

    showMessage("Materi berhasil ditandai selesai!", "success");

    await loadMaterials();
  } catch (error) {
    console.error("Gagal menyimpan progres:", error);

    button.disabled = false;
    button.innerHTML = `
            <i class="bi bi-check-circle"></i>
            Tandai Selesai
        `;

    showMessage("Gagal menyimpan progres: " + error.message);
  }
}

/* =====================================================
   LOGOUT
===================================================== */

document
  .getElementById("logoutButton")
  .addEventListener("click", async function () {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      showMessage("Gagal keluar dari akun: " + error.message);
      return;
    }

    window.location.href = "student-login.html";
  });

/* =====================================================
   MENU MOBILE
===================================================== */

document
  .getElementById("mobileMenuButton")
  .addEventListener("click", function () {
    document.getElementById("sidebar").classList.toggle("show");
  });

/* =====================================================
   INISIALISASI HALAMAN
===================================================== */

async function initStudentMaterials() {
  currentStudent = await getLoggedInStudent();

  if (!currentStudent) return;

  await loadMaterials();
}

initStudentMaterials();
