# 🗺️ RouteSmart – Intelligent Route Planner

\<p align="center">   \<strong>Plan Smarter. Travel Better. Choose the Best Route.\</strong> \</p>

\<p align="center">   🚀 \<a href="[https://routesmart-app.vercel.app/](https://routesmart-app.vercel.app/)">\<strong>LIVE WEBSITE – TRY ROUTESMART\</strong>\</a> \</p>

RouteSmart is a full-stack intelligent route-planning web application designed to help users discover, compare, and navigate alternative driving routes.

It combines interactive maps, route optimization, live location tracking, journey history, and an AI-powered travel assistant in a modern and responsive interface.

---

## ✨ Key Features
- 🛣️ **Smart Route Planning** – Find available driving routes between locations.
- 🔀 **Alternative Route Comparison** – Compare routes by distance and estimated travel time.
- 🗺️ **Interactive Map** – Explore routes using Leaflet and OpenStreetMap.
- 🤖 **AI Travel Assistant** – Get intelligent answers using Groq AI.
- 📍 **Live Location Tracking** – Detect and track your current location.
- 🧭 **Navigation Assistance** – View live speed, remaining distance, and estimated arrival time.
- ⚠️ **Route Deviation Alerts** – Get notified when you move away from your selected route.
- 🕘 **Recent Journeys** – Save, reopen, and manage previous journeys.
- 🔎 **Location Autocomplete** – Get location suggestions while typing.
- 📱 **Responsive Design** – Access RouteSmart across desktop and mobile devices.

---

## 🛠️ Technology Stack

### Frontend
- React.js
- JavaScript
- HTML5 & CSS3
- Vite
- Leaflet & React Leaflet
- Framer Motion
- Lucide React

### Backend
- Python
- Django
- Django REST Framework
- Groq AI

### Database
- TiDB Cloud (MySQL compatible)

### APIs & Services
- OpenRouteService
- Geoapify
- OpenStreetMap
- Browser Geolocation API

### Deployment
- Vercel – Frontend
- Render – Backend
- TiDB Cloud – Database


---

## 🏗️ Project Architecture

RouteSmart follows a full-stack architecture:

1. **React Frontend:** Handles the user interface, map interactions, and user requests.
2. **Django Backend:** Processes API requests and manages application logic.
3. **External APIs:** Provide route information, location suggestions, and AI responses.
4. **TiDB Database:** Stores recent journey information.
5. **Cloud Deployment:** Vercel hosts the frontend, while Render hosts the backend.

## 📂 Project Structure

```text
RouteSmart/
│
├── backend/
│   ├── config/
│   ├── api/
│   ├── certs/
│   ├── manage.py
│   ├── requirements.txt
│   └── build.sh
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```


---

## ⚙️ Installation & Setup

Follow these steps to run RouteSmart locally.

### Prerequisites

- Python 3.10+
- Node.js and npm
- Git
- Required API credentials

### 1. Clone the Repository

```bash
git clone https://github.com/PavanKumar-393/RouteSmart.git
cd RouteSmart
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**Windows:**
```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your required environment variables in a `.env` file.

Run database migrations:

```bash
python manage.py migrate
```

Start the Django server:

```bash
python manage.py runserver
```

Backend URL: `http://127.0.0.1:8000/`

### 3. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173/`

## 🔐 Environment Variables

Configure the required API keys, database credentials, and Django settings in your backend `.env` file.

**Important:** Never commit your `.env` file, API keys, or database passwords to GitHub.


---

## 🌐 Live Deployment

RouteSmart is deployed and publicly accessible.

- **Frontend:** [Vercel](https://vercel.com/)
- **Backend:** [Render](https://render.com/)
- **Database:** [TiDB Cloud](https://tidbcloud.com/)

🚀 **Live Application:** https://routesmart-app.vercel.app/

## 🎯 Project Objective

RouteSmart demonstrates practical full-stack development skills, including frontend engineering, REST API development, database integration, third-party API integration, AI implementation, and cloud deployment.

## 👨‍💻 Author

**Pavan Kumar**

- GitHub: [PavanKumar-393](https://github.com/PavanKumar-393)
- Project Repository: [RouteSmart](https://github.com/PavanKumar-393/RouteSmart)
- Live Demo: [RouteSmart Website](https://routesmart-app.vercel.app/)

---

⭐ If you find RouteSmart interesting, consider giving this repository a star!