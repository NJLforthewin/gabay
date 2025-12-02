import React from 'react';
import ReactDOM from 'react-dom/client';
import './utils/logger'; // Initialize logger (disables console in production)
import App from './App';
import './styles/index.css';

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);