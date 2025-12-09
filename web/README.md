# FFCA Bus Connect 🚌

A full-stack application that transforms static PDF bus schedules into an interactive, location-aware map for FFCA South Middle School students and parents.

![Project Search Demo](https://placehold.co/600x400?text=App+Screenshot+Placeholder)

## 🚀 The Problem
Bus schedules are distributed as dense, 50-page PDF files. Finding the nearest stop requires scrolling through pages, guessing locations, and manually checking distances on a separate map application.

## 💡 The Solution
FFCA Bus Connect automates this process. It parses the raw schedule data, geocodes every stop, and provides a modern web interface where users can:
1.  **View all routes** on an interactive map.
2.  **Search** for their home address.
3.  **Instantly find** the closest bus stop, sorted by walking distance.
4.  **Visualize** the path with auto-zooming and highlighting logic.

## 🛠️ Tech Stack

### Frontend
*   **Next.js 16** (App Router): React framework for performance and server-side capabilities.
*   **React-Leaflet**: Open-source interactive maps.
*   **Tailwind CSS**: Modern, responsive styling.

### Backend & Data Engineering
*   **Python**: Custom ETL (Extract, Transform, Load) pipeline.
    *   `pypdf`: Extracts text from raw PDF schedules.
    *   `re` & `json`: Standard libraries used to clean and normalize inconsistent address data.
*   **Google Maps API**: 
    *   **Geocoding**: Converts text addresses into high-precision Latitude/Longitude coordinates.
    *   **Proxy API**: A secure Next.js Server Route (`/api/geocode`) protects the API key while serving client requests.

## 🏗️ Architecture

```mermaid
graph LR
A[PDF Schedules] -- Python Script --> B(JSON Data)
B -- Geocoding Script --> C(Google Maps API)
C --> D[Enriched JSON]
D --> E[Next.js App]
E -- User Search --> F[Server Proxy]
F -- Secure Request --> C
```

## 📦 Installation & Setup

### Prerequisites
*   Node.js 18+
*   Python 3.9+
*   Google Maps API Key (Geocoding API enabled)

### 1. Data Pipeline (Python)
Extract and prepare the bus stop data.
```bash
# parse the pdf to json
python scripts/parse_routes.py

# geocode the addresses (requires API KEY)
export GOOGLE_MAPS_API_KEY="your_key_here"
python scripts/geocode_stops.py

# deploy data to frontend
python scripts/deploy_data.py
```

### 2. Web Application (Next.js)
```bash
cd web

# Install dependencies
npm install

# Configure Environment
# Create a .env.local file with your API key
echo "GOOGLE_MAPS_API_KEY=your_key_here" > .env.local

# Run Development Server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## 🌟 Key Features
*   **Route Filtering**: Toggle between All Routes or specific ones (e.g., "Route 1").
*   **Smart Search**: Backend proxy enables fuzzy search for tricky suburban addresses.
*   **Proximity Sorting**: Uses the Haversine formula to calculate real-time distances.
*   **User-Centric UX**: The map automatically focuses on the user's location and the single nearest stop for clarity.

## 📄 License
MIT
