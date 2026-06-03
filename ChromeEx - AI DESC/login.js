document.getElementById('loginForm').addEventListener('submit', function (e) {
  e.preventDefault();

  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const alertBox = document.getElementById('alert');

  // Basic login logic (replace with actual authentication)
  if (username === 'admin' && password === 'password') {
    // Successful login
    alertBox.style.display = 'none'; // Hide any previous alerts
    document.getElementById('uploadForm').style.display = 'block';  // Show the upload form
  } else {
    // Failed login
    alertBox.style.display = 'block';
    alertBox.textContent = 'Incorrect username or password. Please try again.';
  }
});

document.getElementById('uploadBtn').addEventListener('click', function () {
  const file = document.getElementById('fileInput').files[0];
  const alertBox = document.getElementById('alert');

  if (file) {
    // Simulate file upload logic (replace with actual file upload)
    alertBox.style.display = 'none'; // Hide alert box
    alert('File uploaded successfully!');
  } else {
    // Show an error if no file is selected
    alertBox.style.display = 'block';
    alertBox.textContent = 'Please select a file to upload.';
  }
});
