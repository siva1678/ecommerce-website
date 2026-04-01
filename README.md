# 🛒 E-Commerce Website

A full-stack e-commerce web application with user shopping, admin dashboard, MySQL database, JWT authentication, and Razorpay payment integration.

---

## 👥 Team

| Member | Role | GitHub |
|--------|------|--------|
| Siva   | Backend + Database | [@siva](https://github.com/) |
| [Partner Name] | Frontend + UI | [@partner](https://github.com/) |

---

## 🗂 Project Structure

```
ecommerce-website/
├── USER/                    ← Customer-facing pages
│   ├── index.html           ← Home / Product listing
│   ├── login.html           ← User login
│   ├── signup.html          ← User registration
│   ├── cart.html            ← Shopping cart
│   ├── orders.html          ← Order history
│   ├── profile.html         ← User profile
│   ├── about.html
│   ├── help.html
│   ├── privacy.html
│   ├── terms.html
│   ├── css/style.css        ← Styles
│   └── js/
│       ├── script.js        ← Main frontend logic
│       └── ECOMMM.js        ← E-commerce functions
│
├── ADMIN/                   ← Admin dashboard
│   ├── admin.html           ← Main dashboard
│   ├── admin-login.html     ← Admin login
│   ├── CSS/admin.css        ← Admin styles
│   └── JS/admin.js          ← Admin logic
│
├── backend/                 ← Node.js + Express API
│   ├── server.js            ← Main server file
│   ├── package.json
│   └── .env.example         ← Environment template
│
├── images/                  ← Static images
├── .env.example             ← Root environment template
├── .gitignore
└── README.md
```

---

## ⚙️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Auth | JWT (JSON Web Tokens) |
| Payments | Razorpay |
| Email | Nodemailer |
| File Upload | Multer |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MySQL 8+
- A Razorpay test account (free at dashboard.razorpay.com)

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/ecommerce-website.git
cd ecommerce-website
```

### 2. Set up the database
Open MySQL and run:
```sql
CREATE DATABASE ecommerce;
```
Then import any provided SQL schema file.

### 3. Configure environment variables

Copy the example files and fill in your own values:
```bash
# Root level
copy .env.example .env

# Backend
copy backend/.env.example backend/.env
```

Open `.env` and `backend/.env` and replace placeholder values with your actual:
- MySQL password
- JWT secret (any long random string)
- Razorpay test API keys (from dashboard.razorpay.com)

### 4. Install backend dependencies
```bash
cd backend
npm install
```

### 5. Start the backend server
```bash
node server.js
```
Server runs at **http://localhost:3000**

### 6. Open the frontend
Open `USER/index.html` in your browser, or serve the project with VS Code Live Server.

---

## 🔑 Environment Variables

| Variable | Description |
|----------|-------------|
| `DB_HOST` | MySQL host (usually `localhost`) |
| `DB_USER` | MySQL username |
| `DB_PASSWORD` | MySQL password |
| `DB_NAME` | Database name (`ecommerce`) |
| `PORT` | Backend port (default: 3000) |
| `JWT_SECRET` | Secret key for JWT tokens |
| `RAZORPAY_KEY_ID` | Razorpay test key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay test key secret |

> ⚠️ **Never commit `.env` files.** They are listed in `.gitignore`.

---

## 🌿 Git Branches

| Branch | Purpose |
|--------|---------|
| `main` | Stable, production-ready code |
| `dev` | Active development — merge here first |
| `feature/your-feature-name` | Individual feature work |

---

## 🤝 Contributing (Team Workflow)

1. Always pull latest before starting: `git pull origin dev`
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make changes and commit: `git commit -m "feat: description"`
4. Push branch: `git push origin feature/my-feature`
5. Open a Pull Request → `dev`
6. Other member reviews and merges

---

## 📋 Commit Message Format

```
feat: add product search filter
fix: cart total calculation bug
style: update button colours
docs: update README setup steps
```

---

## 📄 License

MIT License — see LICENSE file for details.
