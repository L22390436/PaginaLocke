// 1. Inicializar Supabase
const SUPABASE_URL = 'https://lloihdxxckkfcunzmhix.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ggSHYHmqxwI_cC49Xy-YbA_JxI4RO2z';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 2. Elementos del DOM de autenticación
const authView = document.getElementById('auth-view');
const dashboardView = document.getElementById('dashboard-view');
const loginForm = document.getElementById('login-form');
const btnLogout = document.getElementById('btn-logout');
const authMessage = document.getElementById('auth-message');
const userEmailDisplay = document.getElementById('user-email-display');

// 3. Comprobar sesión y actualizar UI
async function checkSession() {
    const { data: { session } } = await supabaseClient.auth.getSession();

    if (session) {
        authView.style.display = 'none';
        dashboardView.style.display = 'block';
        userEmailDisplay.textContent = session.user.email;
        await loadMyPokemon();
    } else {
        authView.style.display = 'block';
        dashboardView.style.display = 'none';
    }
}

// 4. Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    authMessage.textContent = "Iniciando sesión...";
    authMessage.style.color = "var(--text)";

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

    if (error) {
        authMessage.textContent = "Error: " + error.message;
        authMessage.style.color = "var(--negative)";
    } else {
        authMessage.textContent = "";
        await checkSession();
    }
});

// 5. Logout
btnLogout.addEventListener('click', async () => {
    await supabaseClient.auth.signOut();
    checkSession();
});