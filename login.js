const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginAlert = document.getElementById("loginAlert");

// Menampilkan pesan
function showLoginMessage(message, type = "danger") {
  loginAlert.innerHTML = `
        <div class="alert alert-${type} small" role="alert">
            ${message}
        </div>
    `;
}

// Memeriksa apakah pengguna sudah login
async function checkExistingSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error || !data.session) {
    return;
  }

  await checkAdminRole(data.session.user.id);
}

// Memeriksa role pengguna
async function checkAdminRole(userId) {
  const { data: profile, error } = await supabaseClient
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .maybeSingle();

  if (error || !profile || profile.role !== "admin") {
    await supabaseClient.auth.signOut();

    showLoginMessage("Akun ini tidak memiliki akses sebagai admin.");

    return false;
  }

  window.location.href = "dashboard.html";

  return true;
}

// Proses login
loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  loginButton.disabled = true;
  loginButton.textContent = "Memproses login...";

  loginAlert.innerHTML = "";

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) {
      throw error;
    }

    const isAdmin = await checkAdminRole(data.user.id);

    if (!isAdmin) {
      return;
    }
  } catch (error) {
    console.error("Login gagal:", error);

    showLoginMessage("Login gagal. Periksa kembali email dan password kamu.");
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Masuk ke Dashboard";
  }
});
