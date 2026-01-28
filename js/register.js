document.addEventListener('DOMContentLoaded', () => {
  redirectIfLoggedIn();
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm-password').value;

  // Reset errors
  document.querySelectorAll('.form-error').forEach(el => el.classList.add('hidden'));

  // Validate
  let hasError = false;

  if (!name || name.length < 2) {
    document.getElementById('name-error').textContent = 'Name must be at least 2 characters';
    document.getElementById('name-error').classList.remove('hidden');
    hasError = true;
  }

  if (!isValidEmail(email)) {
    document.getElementById('email-error').textContent = 'Please enter a valid email address';
    document.getElementById('email-error').classList.remove('hidden');
    hasError = true;
  }

  if (!isValidPassword(password)) {
    document.getElementById('password-error').textContent = 'Password must be at least 6 characters';
    document.getElementById('password-error').classList.remove('hidden');
    hasError = true;
  }

  if (password !== confirmPassword) {
    document.getElementById('confirm-password-error').textContent = 'Passwords do not match';
    document.getElementById('confirm-password-error').classList.remove('hidden');
    hasError = true;
  }

  if (hasError) return;

  try {
    await register(email, password, name);
    showToast('Account created successfully!', 'success');

    // Redirect to login
    setTimeout(() => {
      window.location.href = './login.html';
    }, 500);
  } catch (error) {
    showToast(error.message || 'Registration failed. Email may already be in use.', 'error');
  }
});