# ⛽ Vehicle Fuel Efficiency Tracker

> A small web app to log every fuel fill-up and see how efficiently your vehicles actually run — with family sharing, fuel-pass QR storage and a renewal calendar. Built with **React + Firebase**.

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB) ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white) ![Firebase](https://img.shields.io/badge/Firebase-Auth_%2B_Firestore-FFCA28?logo=firebase&logoColor=black) ![Recharts](https://img.shields.io/badge/Recharts-FF6384) ![Hosting](https://img.shields.io/badge/Firebase-Hosting-FFA000?logo=firebase&logoColor=white)

---

## Screenshots

**Dashboard** — fleet totals, per-vehicle compliance cards, and fuel-trend charts.

![Dashboard](images/dashboard.png)

![Analytics charts](images/analytics.png)

| Digital Fuel Pass | Add a fill-up | Bill history |
|---|---|---|
| ![Fuel Pass](images/fuel-pass.png) | ![Add Bill](images/add-bill.png) | ![History](images/history.png) |

<sub>Screenshots use sample data.</sub>

---

## What it does

A personal/family fuel log that turns fill-up receipts into useful numbers and charts.

- 🔐 **Google sign-in** (Firebase Authentication).
- 🚗 **Multiple vehicles** — add each vehicle and keep its details in one place.
- 🧾 **Bill entry** — log each fill-up (litres, date/time, vehicle) as you go.
- 📊 **Dashboard analytics** — bar/line charts (Recharts) of consumption and efficiency over time.
- 🗓️ **Renewal calendar** — track upcoming dates and drop them straight into your own calendar.
- 📱 **Fuel-pass QR** — store each vehicle's national fuel-pass QR link for quick access.
- 👪 **Family sharing** — join a family by ID so vehicles and fill-ups are shared across members.
- 🕘 **History** — a combined log of every bill across the whole family.

## Tech

- **React 19** + **Vite** single-page app, **React Router** for navigation.
- **Firebase** — Authentication (Google) and **Firestore** for `users`, `vehicles` and `bills`.
- **Recharts** for the dashboard, **lucide-react** for icons.
- Deployed on **Firebase Hosting**.

## Running it locally

```bash
npm install
npm run dev
```

Firebase keys are read from environment variables (never committed). Create a `.env` with your own Firebase web-app config:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

## Project layout

```
src/
  pages/        Dashboard · FuelPass · BillEntry · History · UpdateOldBills · Family · Login
  components/   Layout · ProtectedRoute · RenewalCalendar · AddToCalendarButton
  contexts/     AuthContext  (auth + family state)
  firebase.js   Firebase app, Auth and Firestore setup
```

---

<sub>A personal side project — built to stop guessing at fuel mileage and just track it.</sub>
