document.addEventListener('DOMContentLoaded', () => {
  redirectIfLoggedIn();
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  // Reset errors
  document.querySelectorAll('.form-error').forEach(el => el.classList.add('hidden'));

  // Validate
  let hasError = false;

  if (!isValidEmail(email)) {
    document.getElementById('email-error').textContent = 'Please enter a valid email address';
    document.getElementById('email-error').classList.remove('hidden');
    hasError = true;
  }

  if (!password) {
    document.getElementById('password-error').textContent = 'Password is required';
    document.getElementById('password-error').classList.remove('hidden');
    hasError = true;
  }

  if (hasError) return;

  try {
    const data = await login(email, password);
    showToast('Login successful!', 'success');

    // Redirect based on role
    setTimeout(() => {
      // All of your HTML files (`login.html`, `admin.html`, `user.html`) live
      // in the same folder, so we should NOT go up a directory with `../`.
      if (data.user.role === 'admin') {
        window.location.href = './admin.html';
      } else {
        window.location.href = './user.html';
      }
    }, 500);
  } catch (error) {
    showToast(error.message || 'Invalid email or password', 'error');
  }
});