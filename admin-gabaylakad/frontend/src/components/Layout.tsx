import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout-container" style={styles.container}>
      <style>
        {`
          /* 1. CRITICAL FIX: Global Box Sizing prevents "Ghost Scroll" */
          * {
            box-sizing: border-box;
          }
          
          body, html {
            margin: 0;
            padding: 0;
            width: 100%;
            overflow-x: hidden; /* Stops horizontal scroll */
          }

          /* Terminal Cursor Animation */
          @keyframes blink { 50% { opacity: 0; } }
          .cursor-blink { animation: blink 1s step-end infinite; }
          
          /* Link Hover Effects */
          a { text-decoration: none; }
          .nav-link:hover { 
            background-color: #0000aa; 
            color: white !important; 
          }

          /* --- RESPONSIVE LOGIC --- */
          @media (max-width: 768px) {
            .layout-container {
              flex-direction: column !important;
            }

            /* Sidebar becomes a top header */
            .sidebar-panel {
              width: 100% !important;
              height: auto !important;
              border-right: none !important;
              border-bottom: 2px solid #000;
              padding: 15px !important;
            }

            /* Main content takes remaining space */
            .main-content {
              width: 100% !important;
              padding: 15px !important;
            }

            /* Navigation becomes a horizontal row */
            .nav-list {
              display: flex;
              flex-direction: row;
              flex-wrap: wrap;
              gap: 15px;
              margin-top: 10px !important;
            }

            /* Hide the tree structure '|--' on mobile for cleaner look */
            .tree-graphic {
              display: none;
            }
            
            /* Add brackets on mobile to look like tabs [ ITEM ] */
            .nav-item-content::before { content: "[ "; color: #666; }
            .nav-item-content::after { content: " ]"; color: #666; }

            /* Mobile Logout */
            .mobile-logout {
              display: block !important;
              margin-top: 15px;
              padding-top: 15px;
              border-top: 1px dashed #999;
            }
            .desktop-session {
              display: none !important;
            }
          }
        `}
      </style>

      {/* --- SIDEBAR / HEADER --- */}
      <div className="sidebar-panel" style={styles.sidebar}>
        
        {/* Branding */}
        <div style={styles.brand}>
          root@localhost:~/admin#
        </div>

        {/* Navigation */}
        <nav style={styles.nav}>
          {/* Only show parent dir on Desktop */}
          <div className="desktop-only" style={{...styles.dirRoot, display: window.innerWidth <= 768 ? 'none' : 'block'}}>
            /var/www/html/
          </div>
          
          <ul className="nav-list" style={styles.ul}>
            
            <li style={styles.li}>
              <span className="tree-graphic" style={styles.treeGraphic}>|-- </span>
              <span className="nav-item-content">
                <Link 
                  to="/dashboard" 
                  className="nav-link"
                  style={isActive('/dashboard') ? styles.activeLink : styles.link}
                >
                  dashboard/
                </Link>
              </span>
              {isActive('/dashboard') && <span className="cursor-blink">_</span>}
            </li>

            <li style={styles.li}>
              <span className="tree-graphic" style={styles.treeGraphic}>|-- </span>
              <span className="nav-item-content">
                <Link 
                  to="/devices" 
                  className="nav-link"
                  style={isActive('/devices') ? styles.activeLink : styles.link}
                >
                  devices/
                </Link>
              </span>
              {isActive('/devices') && <span className="cursor-blink">_</span>}
            </li>

            <li style={styles.li}>
              <span className="tree-graphic" style={styles.treeGraphic}>|-- </span>
              <span className="nav-item-content">
                <Link 
                  to="/users" 
                  className="nav-link"
                  style={isActive('/users') ? styles.activeLink : styles.link}
                >
                  users/
                </Link>
              </span>
              {isActive('/users') && <span className="cursor-blink">_</span>}
            </li>

            <li style={styles.li}>
              <span className="tree-graphic" style={styles.treeGraphic}>|-- </span>
              <span className="nav-item-content">
                <Link 
                  to="/archived-users" 
                  className="nav-link"
                  style={isActive('/archived-users') ? styles.activeLink : styles.link}
                >
                  archived-users/
                </Link>
              </span>
              {isActive('/archived-users') && <span className="cursor-blink">_</span>}
            </li>

            <li style={styles.li}>
              <span className="tree-graphic" style={styles.treeGraphic}>|-- </span>
              <span className="nav-item-content">
                <Link 
                  to="/system" 
                  className="nav-link"
                  style={isActive('/system') ? styles.activeLink : styles.link}
                >
                  system.log/
                </Link>
              </span>
              {isActive('/system') && <span className="cursor-blink">_</span>}
            </li>
          
          </ul>
        </nav>

        {/* Desktop Session Info */}
        <div className="desktop-session" style={styles.sessionPanel}>
          <div style={styles.divider}></div>
          <div style={styles.sessionHeader}>[ PID: {Math.floor(Math.random() * 8000 + 1000)} ]</div>
          
          <div style={styles.kvPair}>
            <span style={styles.key}>USER:</span> 
            <span style={styles.val}>{user?.username || user?.email || 'admin'}</span>
          </div>
          
          <div style={{marginTop: '15px'}}>
            <button onClick={handleLogout} style={styles.logoutBtn}>
              $ exit
            </button>
          </div>
        </div>

        {/* Mobile Logout (Hidden on Desktop) */}
        <div className="mobile-logout" style={{display: 'none'}}>
          <button onClick={handleLogout} style={{...styles.logoutBtn, border: 'none', padding: 0, textDecoration: 'underline'}}>
             Logout (Exit Session)
          </button>
        </div>

      </div>

      {/* --- MAIN CONTENT --- */}
      <div className="main-content" style={styles.main}>
        {children}
      </div>
    </div>
  );
};

// --- STYLES ---
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    minHeight: '100vh',
    width: '100%',
    fontFamily: '"Consolas", "Courier New", monospace',
    backgroundColor: '#ffffff',
    color: '#000000',
  },
  sidebar: {
    width: '260px',
    backgroundColor: '#f4f4f4',
    borderRight: '1px solid #000000',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    fontSize: '13px',
    flexShrink: 0, 
    // Important: box-sizing handled by global CSS now, but kept explicitly here
    boxSizing: 'border-box', 
  },
  brand: {
    fontSize: '14px',
    fontWeight: 'bold',
    marginBottom: '20px',
    borderBottom: '1px solid #000',
    paddingBottom: '10px',
  },
  nav: {
    flex: 1,
  },
  dirRoot: {
    fontWeight: 'bold',
    marginBottom: '8px',
    color: '#000',
  },
  ul: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    paddingLeft: '10px',
  },
  li: {
    marginBottom: '6px',
    display: 'flex',
    alignItems: 'center',
    whiteSpace: 'nowrap',
  },
  treeGraphic: {
    color: '#666',
    marginRight: '6px',
    fontFamily: 'monospace',
  },
  link: {
    color: '#0000EE', 
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  activeLink: {
    backgroundColor: '#000', 
    color: '#fff',
    padding: '0 4px',
    fontWeight: 'bold',
  },
  sessionPanel: {
    marginTop: 'auto',
    fontSize: '12px',
  },
  divider: {
    borderTop: '1px dashed #999',
    margin: '15px 0',
  },
  sessionHeader: {
    marginBottom: '8px',
    color: '#555',
    fontWeight: 'bold',
  },
  kvPair: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '4px',
  },
  key: { color: '#666' },
  val: { fontWeight: 'bold' },
  logoutBtn: {
    backgroundColor: 'transparent',
    border: '1px solid #000',
    color: '#000',
    padding: '6px 10px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontWeight: 'bold',
    width: '100%',
    textAlign: 'left',
  },
  main: {
    flex: 1,
    padding: '0', 
    overflowY: 'auto',
    // Removed maxWidth: 100vw to fix scroll issue
    width: '100%', 
  }
};

export default Layout;