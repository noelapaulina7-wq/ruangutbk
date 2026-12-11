const studentLoginForm = document.getElementById("studentLoginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

// Menampilkan pesan
function showLoginMessage(message, type) {
  loginMessage.textContent = message;
  loginMessage.className = `alert alert-${type}`;
  loginMessage.style.display = "block";
}

// Menyembunyikan pesan
function hideLoginMessage() {
  loginMessage.style.display = "none";
}

// Tampilkan atau sembunyikan password
document
  .getElementById("togglePassword")
  .addEventListener("click", function () {
    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";

    this.innerHTML = isPassword
      ? '<i class="bi bi-eye-slash"></i>'
      : '<i class="bi bi-eye"></i>';
  });

// Proses login siswa
studentLoginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  hideLoginMessage();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showLoginMessage("Email dan password wajib diisi.", "danger");
    return;
  }

  loginButton.disabled = true;
  loginButton.textContent = "Memeriksa akun...";

  try {
    // 1. Login melalui Supabase Authentication
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) {
      throw error;
    }

    if (!data.user) {
      throw new Error("Akun tidak ditemukan.");
    }

    // 2. Periksa status verifikasi email
    if (!data.user.email_confirmed_at) {
      await supabaseClient.auth.signOut();

      throw new Error(
        "Email belum diverifikasi. Silakan periksa email dan klik tautan verifikasi terlebih dahulu.",
      );
    }

    // 3. Ambil role dari tabel profiles
    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      await supabaseClient.auth.signOut();

      throw new Error(
        "Profil akun tidak ditemukan. Silakan hubungi administrator.",
      );
    }

    // 4. Pastikan akun merupakan siswa
    if (profile.role !== "student") {
      await supabaseClient.auth.signOut();

      throw new Error(
        "Akun ini bukan akun siswa. Silakan gunakan halaman login yang sesuai.",
      );
    }

    // 5. Login berhasil
    showLoginMessage(
      `Login berhasil. Selamat datang, ${profile.full_name}!`,
      "success",
    );

    loginButton.textContent = "Berhasil masuk";

    // Dashboard siswa akan kita buat pada progress berikutnya
    setTimeout(() => {
      window.location.href = "student-dashboard.html";
    }, 1200);
  } catch (error) {
    console.error("Kesalahan login siswa:", error);

    showLoginMessage(
      error.message || "Terjadi kesalahan. Silakan coba lagi.",
      "danger",
    );

    loginButton.disabled = false;
    loginButton.textContent = "Masuk";
  }
});
