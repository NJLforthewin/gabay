/// <reference types="vite/client" />
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Call the admin backend login endpoint
      const loginUrl = import.meta.env.VITE_API_LOGIN_URL || 'http://localhost:5001/api/admin/login';
      const response = await axios.post(loginUrl, {
        username,
        password
      });

      const { token, user } = response.data;
      
      // Store token and user info
      login(token, user);
      navigate('/dashboard');
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.response?.data?.message || 'ACCESS DENIED: Invalid credentials');
      setIsLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <style>
        {`
          body { margin: 0; background-color: #fff; }
          .input-terminal:focus {
            background-color: #000;
            color: #fff;
            outline: none;
          }
          .input-terminal::placeholder {
            color: #999;
          }
          .submit-btn:hover {
            background-color: #000 !important;
            color: #fff !important;
            cursor: pointer;
          }
          @keyframes blink { 50% { opacity: 0; } }
          .cursor { animation: blink 1s step-end infinite; }
        `}
      </style>

      {/* Login "Window" */}
      <div style={styles.loginBox}>
        
        {/* Window Header */}
        <div style={styles.headerBar}>
          <span>/bin/login_secure</span>
        </div>

        <div style={styles.content}>
          <div style={styles.banner}>
            <pre style={{margin: 0}}>
{`   ___  ___  ___  ______
  / _ \\/ _ \\/ _ \\/_  __/
 / , _/ // / // / / /   
/_/|_|\\___/\\___/ /_/    `}
            </pre>
            <p style={{marginTop: '10px', fontSize: '11px'}}>
              UNAUTHORIZED ACCESS IS PROHIBITED.<br/>
              ALL ATTEMPTS ARE LOGGED.
            </p>
          </div>

          <form onSubmit={handleLogin} style={styles.form}>
            {error && (
              <div style={styles.errorBanner}>
                *** {error} ***
              </div>
            )}

            <div style={styles.fieldRow}>
              <label style={styles.label}>LOGIN:</label>
              <input 
                style={styles.input} 
                className="input-terminal"
                type="text" 
                value={username} 
                onChange={(e) => setUsername(e.target.value)} 
                placeholder="username"
                autoComplete="off"
                required 
              />
            </div>

            <div style={styles.fieldRow}>
              <label style={styles.label}>PASS :</label>
              <input 
                style={styles.input} 
                className="input-terminal"
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="password"
                required 
              />
            </div>

            <div style={styles.statusLine}>
              {isLoading ? (
                <span>&gt; AUTHENTICATING<span className="cursor">_</span></span>
              ) : (
                <span className="cursor">&gt; WAITING FOR INPUT...</span>
              )}
            </div>

            <button 
              type="submit" 
              style={styles.button}
              className="submit-btn"
              disabled={isLoading}
            >
              [ EXECUTE_LOGIN ]
            </button>
          </form>
        </div>
      </div>
      
      <div style={styles.footer}>
        System ID: {Math.floor(Math.random() * 999999)} // Port 22 Open
      </div>
    </div>
  );
};

// CSS-in-JS Styles
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    minHeight: '100vh',
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff', // Stark white
    fontFamily: '"Consolas", "Courier New", monospace',
    color: '#000',
    padding: '20px',
    boxSizing: 'border-box',
  },
  loginBox: {
    width: '100%',
    maxWidth: '450px',
    border: '2px solid #000',
    backgroundColor: '#fff',
    boxShadow: '10px 10px 0px rgba(0,0,0,0.1)', // Hard shadow, not soft
  },
  headerBar: {
    backgroundColor: '#000',
    color: '#fff',
    padding: '5px 10px',
    display: 'flex',
    justifyContent: 'space-between',
    fontWeight: 'bold',
    fontSize: '12px',
  },
  content: {
    padding: '30px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  banner: {
    textAlign: 'center',
    marginBottom: '10px',
    borderBottom: '1px dashed #999',
    paddingBottom: '20px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
  },
  fieldRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  label: {
    width: '60px',
    fontWeight: 'bold',
    textAlign: 'right',
  },
  input: {
    flex: 1,
    padding: '8px',
    fontFamily: 'inherit',
    fontSize: '14px',
    border: '1px solid #999',
    backgroundColor: '#fff',
    color: '#000',
    borderRadius: '0', // No rounded corners
  },
  statusLine: {
    fontSize: '12px',
    color: '#666',
    minHeight: '20px',
    marginTop: '10px',
  },
  button: {
    width: '100%',
    padding: '12px',
    fontSize: '14px',
    fontWeight: 'bold',
    fontFamily: 'inherit',
    color: '#000',
    backgroundColor: 'transparent',
    border: '2px solid #000',
    borderRadius: '0',
    cursor: 'pointer',
    marginTop: '10px',
    transition: 'all 0.1s ease',
  },
  errorBanner: {
    color: '#fff',
    backgroundColor: '#aa0000', // Deep red
    padding: '8px',
    fontSize: '12px',
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: '10px',
  },
  footer: {
    marginTop: '40px',
    fontSize: '11px',
    color: '#999',
    textAlign: 'center',
  }
};

export default LoginPage;