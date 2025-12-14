OPEN 3 
cd "C:\Program Files\MySQL\MySQL Server 9.2\bin"
mysqldump -u root -p --no-data gabay_db

cd gabaylakad-app/frontend
npm start

cd gabaylakad-app/backend
npm start

cd "/c/Users/RYZEN 7/Desktop/redis"
./redis-server.exe

cd admin-gabaylakad/frontend
npm start

cd admin-gabaylakad/backend
npm start

# In another terminal:
react-native run-android

cd gabaylakad-app/backend/db

USE gabalakad_database; 

gabay_database

# Adds ONLY frontend changes
git add gabaylakad-app/frontend

# Adds ONLY backend changes
git add gabaylakad-app/backend

cd gabaylakad-app/frontend
# For local development only:
ngrok http 3000

# ⚠️ IMPORTANT FOR TEAM SHARING: Expose BACKEND (port 5000), not frontend (port 3000)!
# Run this instead to share with teammates:
cd gabaylakad-app/backend
ngrok http 5000

\connect root@localhost


USE gabay_db;

node init-db.js

npm run simulate

npm run dev

npm start



Frontend:
Category	Technology
Language	TypeScript (.tsx files)
Framework	React 19.1.1
Styling	Material-UI (MUI) 7.3.4
Routing	React Router 7.9.1
HTTP Client	Axios 0.21.1
Maps	Leaflet, Mapbox GL, React Map GL
Charts	Recharts 3.3.0
State Management	React Context API
Real-time	Socket.io Client 4.8.1
UI Library	Lucide Icons, FontAwesome
PDF Export	jsPDF, jsPDF-AutoTable
Deployment	Netlify (React app)
Backend:
Category	Technology
Language	TypeScript (.ts files)
Framework	Express.js 4.17.1
Runtime	Node.js
Database	MySQL (mysql2 3.15.0)
Authentication	JWT (jsonwebtoken 9.0.2)
Real-time	Socket.io 4.8.1
Email	Nodemailer 7.0.6
Password Hashing	Bcrypt 6.0.0
Caching/Sessions	Redis 5.8.3
Monitoring	Morgan (logging)
CORS	CORS middleware
Deployment	Render (Node.js service)
Build	TypeScript Compiler (tsc)

SELECT u.user_id, u.email, u.name, d.device_id, d.serial_number
                                               -> FROM user u
                                               -> JOIN device d ON u.device_id = d.device_id
                                               -> WHERE d.serial_number = 'GL001';

DELETE FROM device_status WHERE device_id = 62;
DELETE FROM alert WHERE device_id = 62;
DELETE FROM gps_tracking WHERE device_id = 62;
DELETE FROM location_log WHERE device_id = 62;
DELETE FROM sensor_log WHERE device_id = 62;
DELETE FROM battery_status WHERE device_id = 62;
DELETE FROM night_reflector_status WHERE device_id = 62;
DELETE FROM activity_log WHERE device_id = 62;


