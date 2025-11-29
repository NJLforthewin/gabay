const express = require('express');
const path = require('path');
const app = express();


app.use((req, res, next) => {
  const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
  const backendHost = backendUrl.replace(/^https?:\/\//, '');
  // Allow both frontend (for self) and backend (for API calls), plus ngrok domains and Mapbox
  const connectSources = `'self' ${backendUrl} ws://${backendHost} wss://${backendHost} https://*.ngrok-free.dev wss://*.ngrok-free.dev https://api.mapbox.com https://*.tiles.mapbox.com https://events.mapbox.com`;
  res.setHeader('Content-Security-Policy', `default-src 'self'; connect-src ${connectSources}; script-src 'self' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com https://cdnjs.cloudflare.com; font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com; img-src 'self' data: https:;`);
  next();
});

app.use(express.static(path.join(__dirname, 'build')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Frontend server running on port ${PORT}`);
});
