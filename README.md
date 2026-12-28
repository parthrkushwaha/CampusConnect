\# CampusConnect – Smart Campus Complaint \& Facility Management System

🌐 **Live Demo:** https://campusconnect-parth-demo.netlify.app

CampusConnect is a web-based application designed to simplify campus complaint management. It allows students to submit complaints related to campus facilities and enables administrators to track, manage, and update complaint statuses.


## Screenshots

### Admin Dashboard

![Admin Dashboard](Screenshot%202026-12-28%20204803.png)

### Submit Complaint

![Submit Complaint](submit-complaint.png.png)

### Student Dashboard

![Student Dashboard](<img width="1897" height="878" alt="Screenshot 2026-12-28 204742" src="https://github.com/user-attachments/assets/8878d23d-8b44-41f9-99e3-f4807914797f" />
.png)

\## Features


\### Student

\- Student registration and login

\- Secure authentication

\- Submit complaints with descriptions and optional images

\- Select complaint categories

\- View submitted complaints

\- Track complaint status

\- View profile information



\### Admin

\- Secure admin login

\- View all student complaints

\- Search and filter complaints

\- View complaint images and details

\- Update complaint status:

&#x20; - Pending

&#x20; - In Progress

&#x20; - Resolved

\- View complaint statistics



\## Technologies Used



\### Frontend

\- React.js

\- JavaScript

\- HTML5

\- CSS3

\- Vite

\- React Router DOM



\### Backend

\- Python

\- Flask

\- Flask-CORS

\- Flask-Limiter

\- Flask-WTF



\### Database

\- PostgreSQL (Neon)



\### Other Tools

\- Git

\- GitHub

\- Visual Studio Code



\## Project Structure



```text

CampusConnect/
│
├── backend/
│   ├── app.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── csrf.js
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
├── README.md


```



\## Installation and Setup



\### 1. Clone the Repository



```bash

git clone https://github.com/parthrkushwaha/CampusConnect.git

cd CampusConnect

```



\### 2. Backend Setup



Create and activate a virtual environment:



```bash

python -m venv venv

```



Windows PowerShell:



```powershell

.\\venv\\Scripts\\Activate.ps1

```



Install backend dependencies:



```bash

pip install -r backend/requirements.txt

```



Set the secret key:



```powershell

$env:CAMPUSCONNECT\_SECRET\_KEY = (python -c "import secrets; print(secrets.token\_hex(32))")

```



Set the initial admin password if creating a new database:



```powershell

$env:CAMPUSCONNECT\_ADMIN\_PASSWORD = "your-secure-password"

```



Start the backend:



```powershell

python backend/app.py

```



Backend runs at:



`http://localhost:5000`



\### 3. Frontend Setup



Open a separate terminal:



```bash

cd frontend

npm install

npm run dev

```



Frontend runs at:



`http://localhost:5173`



\## Security Features



\- Password hashing

\- Session-based authentication

\- Role-based access control

\- CSRF protection

\- Rate limiting

\- Input validation

\- Secure image upload validation

\- File size restrictions

\- Protected complaint and admin routes



\## Author



\*\*Parth Ramakant Kushwaha\*\*



MSc IT Student | Aspiring Developer



Mumbai, Maharashtra, India



GitHub: \[parthrkushwaha](https://github.com/parthrkushwaha)



LinkedIn: \[parthkushwaha](https://www.linkedin.com/in/parthkushwaha/)



\---



\*CampusConnect – Making campus complaint management simpler and more organized.\*

