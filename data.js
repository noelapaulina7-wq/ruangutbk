// ======================================
// MENGAMBIL DATA MATERI DARI SUPABASE
// ======================================

async function loadCourses() {
  // Tempat menampilkan daftar materi
  const courseList = document.getElementById("courseList");

  try {
    // Mengambil data dari tabel courses
    const { data, error } = await supabaseClient
      .from("courses")
      .select("*")
      .order("title", { ascending: true });

    // Jika terjadi kesalahan
    if (error) {
      throw error;
    }

    // Jika belum ada data
    if (!data || data.length === 0) {
      courseList.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="bi bi-book display-4"></i>
                    <p class="mt-3">Belum ada materi tersedia.</p>
                </div>
            `;
      return;
    }

    // Menampilkan data materi
    courseList.innerHTML = data
      .map((course, index) => {
        return `
                <div class="col-md-6 col-lg-4">

                    <div class="feature-card h-100">

                        <i class="bi bi-book-half"></i>

                        <h5>${escapeHTML(course.title)}</h5>

                        <p>
                            Kategori:
                            ${escapeHTML(course.category)}
                        </p>

                        <a href="#" class="btn btn-primary-custom">
                            Pelajari Materi
                            <i class="bi bi-arrow-right"></i>
                        </a>

                    </div>

                </div>
            `;
      })
      .join("");

    console.log("Data materi berhasil dimuat:", data);
  } catch (error) {
    console.error("Gagal mengambil data materi:", error);

    courseList.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger">
                    Gagal memuat materi.
                    Silakan periksa koneksi Supabase dan pengaturan akses database.
                </div>
            </div>
        `;
  }
}

// ======================================
// MENGAMANKAN TEKS DARI DATABASE
// ======================================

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

// ======================================
// MENJALANKAN FUNGSI
// ======================================

document.addEventListener("DOMContentLoaded", function () {
  const courseList = document.getElementById("courseList");

  if (courseList) {
    loadCourses();
  }
});
