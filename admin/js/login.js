const form = document.getElementById('loginForm');
const errorBox = document.getElementById('loginError');
const btn = document.getElementById('loginBtn');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.style.display = 'none';
  btn.disabled = true;
  btn.innerHTML = '<span class="loading-spinner"></span> Signing in…';

  try {
    await api.post('/auth/login', {
      username: document.getElementById('username').value.trim(),
      password: document.getElementById('password').value,
    });
    window.location.href = '/admin/dashboard.html';
  } catch (err) {
    errorBox.textContent = err.message || 'Login failed. Please try again.';
    errorBox.style.display = 'block';
    btn.disabled = false;
    btn.textContent = 'Sign In';
  }
});

api.get('/auth/me').then(() => { window.location.href = '/admin/dashboard.html'; }).catch(() => {});
