const registerForm = document.getElementById("registerForm");
const registerButton = document.getElementById("registerButton");
const registerMessage = document.getElementById("registerMessage");

const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");

// Menampilkan pesan
function showRegisterMessage(message, type) {
  registerMessage.textContent = message;
  registerMessage.className = `alert alert-${type}`;
  registerMessage.style.display = "block";
}

// Menyembunyikan pesan
function hideRegisterMessage() {
  registerMessage.style.display = "none";
}

// Fitur tampil/sembunyikan password
function setupPasswordToggle(buttonId, inputId) {
  const button = document.getElementById(buttonId);
  const input = document.getElementById(inputId);

  button.addEventListener("click", function () {
    const isPassword = input.type === "password";

    input.type = isPassword ? "text" : "password";

    button.innerHTML = isPassword
      ? '<i class="bi bi-eye-slash"></i>'
      : '<i class="bi bi-eye"></i>';
  });
}

setupPasswordToggle("togglePassword", "password");
setupPasswordToggle("toggleConfirmPassword", "confirmPassword");

// Proses pendaftaran
registerForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  hideRegisterMessage();

  const fullName = fullNameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  if (!fullName || !email || !password || !confirmPassword) {
    showRegisterMessage("Semua kolom wajib diisi.", "danger");
    return;
  }

  if (password.length < 8) {
    showRegisterMessage("Password minimal harus 8 karakter.", "danger");
    return;
  }

  if (password !== confirmPassword) {
    showRegisterMessage("Konfirmasi password tidak sama.", "danger");
    return;
  }

  registerButton.disabled = true;
  registerButton.textContent = "Memproses pendaftaran...";

  try {
    const { data, error } = await supabaseClient.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      throw error;
    }

    if (!data.user) {
      throw new Error("Akun belum berhasil dibuat.");
    }

    registerForm.reset();

    if (data.session) {
      showRegisterMessage(
        "Pendaftaran berhasil! Akunmu sudah dibuat. Silakan masuk ke halaman login siswa.",
        "success",
      );

      setTimeout(() => {
        window.location.href = "student-login.html";
      }, 2000);
    } else {
      showRegisterMessage(
        "Pendaftaran berhasil! Silakan periksa email untuk melakukan verifikasi akun sebelum login.",
        "success",
      );
    }
  } catch (error) {
    console.error("Kesalahan pendaftaran:", error);

    showRegisterMessage(
      error.message || "Terjadi kesalahan saat mendaftar. Silakan coba lagi.",
      "danger",
    );
  } finally {
    registerButton.disabled = false;
    registerButton.textContent = "Daftar Sekarang";
  }
});
