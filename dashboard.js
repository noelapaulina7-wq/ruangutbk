// ==========================================
// RUANGUTBK - ADMIN DASHBOARD
// ==========================================

// ==========================================
// MENGAMBIL JUMLAH DATA
// ==========================================

async function getTotalData(tableName, filters = []) {
  let query = supabaseClient.from(tableName).select("*", {
    count: "exact",
    head: true,
  });

  filters.forEach((filter) => {
    query = query.eq(filter.column, filter.value);
  });

  const { count, error } = await query;

  if (error) {
    throw error;
  }

  return count ?? 0;
}

// ==========================================
// MENGAMBIL JUMLAH SISWA
// ==========================================

async function getTotalStudents() {
  const { count, error } = await supabaseClient
    .from("profiles")
    .select("id", {
      count: "exact",
      head: true,
    })
    .eq("role", "student");

  if (error) {
    throw error;
  }

  return count ?? 0;
}

// ==========================================
// MEMUAT STATISTIK DASHBOARD
// ==========================================

async function loadDashboard() {
  const elements = {
    courses: document.getElementById("totalCourses"),
    instructors: document.getElementById("totalInstructors"),
    students: document.getElementById("totalStudents"),
    questions: document.getElementById("totalQuestions"),
  };

  const statistics = [
    {
      key: "courses",
      label: "Materi Belajar",
      element: elements.courses,
      request: () =>
        getTotalData("courses", [{ column: "is_active", value: true }]),
    },
    {
      key: "instructors",
      label: "Total Pengajar",
      element: elements.instructors,
      request: () => getTotalData("instructors"),
    },
    {
      key: "students",
      label: "Total Siswa",
      element: elements.students,
      request: getTotalStudents,
    },
    {
      key: "questions",
      label: "Soal Latihan",
      element: elements.questions,
      request: () =>
        getTotalData("practice_questions", [
          { column: "is_active", value: true },
        ]),
    },
  ];

  const results = await Promise.allSettled(
    statistics.map((item) => item.request()),
  );

  const chartLabels = [];
  const chartValues = [];

  results.forEach((result, index) => {
    const item = statistics[index];

    if (result.status === "fulfilled") {
      const total = result.value;

      if (item.element) {
        item.element.textContent = total;
      }

      chartLabels.push(item.label);
      chartValues.push(total);
    } else {
      console.error(`Gagal memuat ${item.label}:`, result.reason);

      if (item.element) {
        item.element.textContent = "-";
      }
    }
  });

  createDashboardChart(chartLabels, chartValues);

  console.log("Dashboard admin berhasil dimuat.");
}

// ==========================================
// MEMBUAT GRAFIK DASHBOARD
// ==========================================

function createDashboardChart(labels, values) {
  const canvas = document.getElementById("dashboardChart");

  if (!canvas || typeof Chart === "undefined") {
    return;
  }

  if (window.dashboardChart instanceof Chart) {
    window.dashboardChart.destroy();
  }

  window.dashboardChart = new Chart(canvas, {
    type: "bar",

    data: {
      labels: labels,

      datasets: [
        {
          label: "Jumlah Data",
          data: values,

          backgroundColor: ["#5146c7", "#79a9ed", "#45b8a5", "#f0a35e"],

          borderRadius: 10,
          barThickness: 45,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          enabled: true,
        },
      },

      scales: {
        y: {
          beginAtZero: true,

          ticks: {
            precision: 0,
          },
        },

        x: {
          grid: {
            display: false,
          },
        },
      },
    },
  });
}

// ==========================================
// MENJALANKAN DASHBOARD
// ==========================================

document.addEventListener("DOMContentLoaded", function () {
  loadDashboard();
});
