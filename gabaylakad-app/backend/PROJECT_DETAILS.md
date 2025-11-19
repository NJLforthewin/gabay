# Project Details: GabayLakad App

---

## 1. Languages Used

- **Backend:**  
  - TypeScript (main server and controllers)
  - JavaScript (utility and migration scripts)
- **Frontend:**  
  - TypeScript (React components)
  - React (JSX/TSX)

---

## 2. Database

- **Primary Database:**  
  - MySQL (main DB, see db.js, dump.sql, schema_dump.sql)
  - Tables: user, device, battery_status, location_log, activity_log, alert, night_reflector_status, etc.
  - Views: location_logs_view
- **Other Supported DBs:**  
  - PostgreSQL and Redis referenced, but MySQL is primary

---

## 3. APIs

- **RESTful Endpoints:**  
  - Authentication: /api/auth/login, /api/auth/register
  - Dashboard: /api/dashboard, /api/dashboard/activity, /api/dashboard/location
  - Device: /api/device, /api/device/:id
  - Battery: /api/battery, /api/battery/:id
  - Location: /api/location, /api/location/:id
  - Alert: /api/alert, /api/alert/:id
  - Night Reflector: /api/reflector, /api/reflector/:id
  - Activity Log: /api/activity, /api/activity/:id
  - Legal: /api/legal/privacy, /api/legal/terms
  - Profile: /api/profile
  - Sensor: /api/sensor, /api/sensor/:id
- **WebSocket:**  
  - Real-time updates via Socket.IO

---

## 4. Security

- **Authentication:**  
  - JWT-based authentication
  - Passwords hashed with bcrypt
- **Authorization:**  
  - Middleware checks for valid JWT tokens
- **CORS:**  
  - Configured via cors package
- **Content Security Policy:**  
  - Set in frontend HTML
- **Other:**  
  - Input validation in controllers
  - Secure cookie/session handling (if enabled)

---

## 5. Frameworks & Libraries

- **Backend:**  
  - Express.js
  - Socket.IO
  - bcrypt
  - jsonwebtoken
  - mysql2
  - dotenv
  - morgan
  - nodemailer
  - axios
  - cors
  - TypeScript
- **Frontend:**  
  - React
  - Material-UI
  - React Router
  - @emotion/react
  - TypeScript

---

## 6. Development Tools & Practices

- **IDE:**  
  - Visual Studio Code workspace
- **Scripts:**  
  - Backend: npm start, npm run dev, npm run build, npm run simulate
  - Frontend: npm start, npm run build
- **Testing:**  
  - API endpoint testing (manual, some test files)
- **Type Safety:**  
  - TypeScript throughout
- **Environment Configuration:**  
  - .env files for backend and frontend
- **Database Migration:**  
  - SQL migration scripts

---

## 7. Data Model (Sample Tables)

- **user:**  
  - user_id, first_name, last_name, email, phone_number, impairment_level, device_id, password, etc.
- **device:**  
  - device_id, serial_number, etc.
- **battery_status:**  
  - battery_id, device_id, battery_level, timestamp, etc.
- **location_log:**  
  - log_id, device_id, serial_number, latitude, longitude, timestamp, street_name, city_name, place_name, context_tag, poi_name, poi_type, poi_distance_m, poi_distance_km, poi_lat, poi_lon, etc.
- **activity_log:**  
  - id, device_id, event_type, payload (JSON), timestamp
- **alert:**  
  - alert_id, device_id, type, message, timestamp
- **night_reflector_status:**  
  - id, device_id, status, timestamp

---

## 8. Frontend Structure

- **Pages:**  
  - Dashboard, Profile, History, Location, Sensor, Auth pages (Login, Register, ForgotPassword, ResetPassword, Verify)
- **Components:**  
  - Dashboard cards, Profile panels, Tour components, Export buttons, event logs, sensor logs
- **Styling:**  
  - Material-UI and custom CSS

---

## 9. Real-Time & IoT Simulation

- **Simulator:**  
  - src/utils/dataSimulator.ts simulates device movement, sensor events, battery status, alerts, and reflector status
  - Emits data via API or Socket.IO

---

## 10. Miscellaneous

- **Legal Modals:**  
  - Privacy and Terms modals fetch content from /api/legal/privacy and /api/legal/terms
- **CSV Export:**  
  - Activity logs can be exported as CSV
- **Avatar and Profile Editing:**  
  - Profile and avatar management in frontend

---

**References:**
- backend/src/app.ts
- backend/package.json
- frontend/package.json
- frontend/src/App.tsx
- backend/db/db.js
- dump.sql
- schema_dump.sql
- frontend/public/index.html

If you need details about a specific file, table, API, or feature, let me know!
