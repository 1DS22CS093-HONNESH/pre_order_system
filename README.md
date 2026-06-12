# SmartDine - Smart Restaurant & Table Reservation System with AI

SmartDine is a production-ready, feature-rich Full Stack Restaurant Booking, Table Reservation, and Pre-ordering platform. Designed with curated theme layers, dark modes, and AI integrations.

## Tech Stack
* **Frontend**: React.js (Vite bundle), Tailwind CSS (v3), React Router DOM, Axios, Chart.js, Socket.io-client.
* **Backend**: Node.js, Express.js, JWT Auth, Socket.io, PDFKit (PDF invoice), Nodemailer.
* **Database**: MongoDB with Mongoose.
* **Payment Gateway**: Razorpay Integration (with fully simulated Mock Payment mode).
* **AI Engine**: OpenAI SDK (with smart NLP statistical fallback engines).

---

## Directory Structure

```
smart-restaurant-reservation/
├── backend/
│   ├── src/
│   │   ├── config/          # DB, mail, Razorpay, OpenAI configs
│   │   ├── controllers/     # Controller handlers for all API routes
│   │   ├── middleware/      # Auth protector, Zod/mongoose error handlers
│   │   ├── models/          # 9 Mongoose schemas (User, Restaurant, Table, etc.)
│   │   ├── routes/          # Express route bindings
│   │   ├── services/        # AI chatbot logic, Socket.io broadcasts, emails
│   │   └── utils/           # Invoice pdf generator, DB seeder script
│   ├── .env                 # Port, MongoDB URI, JWT & API keys config
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # UI: Navbar, Footer, ChatBot, NotificationBell
│   │   ├── context/         # React state: Auth, Socket, Cart, Theme
│   │   ├── pages/           # Home, Restaurants, Details, Cart, Profile
│   │   ├── pages/Dashboard/ # Owner and Admin panel layouts
│   │   ├── services/        # Axios client interceptors
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tailwind.config.js
│   └── package.json
├── package.json             # Root-level multi-service script runner
└── README.md
```

---

## Installation & Setup

### Prerequisites
* Node.js (v16+)
* MongoDB installed locally (running on default port `27017`) or a MongoDB Atlas connection string.

### 1. Install dependencies
Run the installation command at the workspace root to automatically install all backend and frontend packages:
```bash
npm run install:all
```

### 2. Configure Environment Variables
Inside the `backend/` directory, customize settings in the `.env` file (copied from `.env.example`):
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/smart-restaurant
JWT_SECRET=supersecretjwtkey12345
JWT_EXPIRES_IN=7d

# OpenAI API Key (leave default for mock NLP standby mode)
OPENAI_API_KEY=your_openai_api_key_here

# Razorpay Credentials (leave default for simulated transactions)
RAZORPAY_KEY_ID=your_razorpay_key_id_here
RAZORPAY_KEY_SECRET=your_razorpay_key_secret_here

# SMTP settings (leave default to print email alerts directly to server logs)
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=2525
```

### 3. Seed Database
Load preconfigured gourmet restaurants, menus, seating layouts, and accounts:
```bash
npm run seed
```

### 4. Boot Development Servers
Start both backend API listening on port `5000` and frontend Vite dev server on port `5173`:
```bash
npm run dev
```

---

## Demo Credentials
After seeding the database, you can log in instantly with the following preconfigured accounts (password: `password123`):
* **Admin Profile**: `admin@smartdine.com` (Suspend users, view platform metrics)
* **Restaurant Owner**: `owner@smartdine.com` (Manage menu CRUD, table status, cook pre-orders)
* **Customer Account**: `customer@smartdine.com` (Search, book tables, pre-order meals, track statuses)

---

## Features Walkthrough

### 1. Smart AI features
* **AI Crowd Forecast**: Predicts occupancy based on booking densities, advising users on peak hours and recommending low-crowd reservation hours.
* **AI Support Chatbot**: Answer booking queries, culinary preferences, and meal choices. Falls back to a rule-based parser in offline mode.
* **Personalized Dish Suggestions**: Tailored dish cards recommending vegetarian, gluten-free, or specific recipes matching the customer's profile preferences.

### 2. Real-time Websocket Updates
Using `Socket.io`:
* New bookings trigger instant popups on the owner's screen.
* Kitchen status shifts (Cooking -> Ready -> Served) broadcast alerts directly to customer dashboards.

### 3. Secure Invoice Downloads
Customers can safely fetch billing invoice PDFs compiled by PDFKit straight to their filesystems without exposing sensitive authorization tokens in links.
