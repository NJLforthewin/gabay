import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { deviceApi, userApi } from '../services/api';

const DeviceDetailPage: React.FC = () => {
  const { deviceId } = useParams<{ deviceId: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  
  const [device, setDevice] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [sensors, setSensors] = useState<any>(null);
  const [nightReflector, setNightReflector] = useState<any>(null);
  const [gsmStatus, setGsmStatus] = useState<any>(null);
  const [location, setLocation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'alerts'>('overview');

  useEffect(() => {
    const fetchDeviceDetails = async () => {
      if (!deviceId || !token) return;
      setLoading(true);
      setError('');
      try {
        // First fetch basic device info and user info
        const deviceStatusRes = await deviceApi.getDeviceStatus(token, deviceId);
        const deviceStatusData = deviceStatusRes.data.device;
        
        // Try to fetch user data if device has a user associated
        if (deviceStatusData.device_id) {
          try {
            const allUsersRes = await userApi.listUsers(token);
            const associatedUser = allUsersRes.data.users?.find((u: any) => u.device_id === parseInt(deviceId));
            if (associatedUser) {
              setUser(associatedUser);
            }
          } catch (err) {
            console.log('Could not fetch user info');
          }
        }
        
        // Then fetch all the detailed info
        const [healthRes, historyRes, alertsRes, sensorsRes, nightRes, gsmRes, locationRes] = await Promise.all([
          deviceApi.getDeviceHealth(token, deviceId),
          deviceApi.getDeviceHealthHistory(token, deviceId, 24),
          deviceApi.getDeviceAlerts(token, deviceId),
          deviceApi.getDeviceSensorStatus(token, deviceId),
          deviceApi.getDeviceNightReflectorStatus(token, deviceId),
          deviceApi.getDeviceGsmStatus(token, deviceId),
          deviceApi.getDeviceLocation(token, deviceId)
        ]);

        setDevice(healthRes.data.device || null);
        setHistory(historyRes.data.history || []);
        setAlerts(alertsRes.data.active_alerts || alertsRes.data.alerts || []);
        setSensors(sensorsRes.data.sensors && sensorsRes.data.sensors.length > 0 ? sensorsRes.data.sensors : null);
        setNightReflector(nightRes.data.status || null);
        setGsmStatus(gsmRes.data.status || null);
        setLocation(locationRes.data.location || null);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to fetch device details');
        console.error('Device fetch error:', err);
      }
      setLoading(false);
    };

    fetchDeviceDetails();
  }, [deviceId, token]);

  const handleAcknowledgeAlert = async (alertId: string) => {
    if (!token) return;
    if(!window.confirm('CONFIRM: Mark alert as resolved?')) return;
    try {
      await deviceApi.acknowledgeAlert(token, alertId);
      setAlerts(alerts.filter(a => a.alert_id !== alertId));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to acknowledge alert');
    }
  };

  const renderProgressBar = (value: number) => {
    const totalBars = 15;
    const filledBars = Math.round((value / 100) * totalBars);
    const emptyBars = totalBars - filledBars;
    return `[${'#'.repeat(filledBars)}${'-'.repeat(emptyBars)}]`;
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div className="blink">READING DEVICE METRICS...</div>
      </div>
    );
  }

  if (!device) {
    return (
      <div style={styles.container}>
        <div style={styles.error}>ERROR 404: DEVICE_NOT_FOUND</div>
        <button onClick={() => navigate('/devices')} style={styles.link}>[ RETURN ]</button>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* INJECTED STYLES FOR SPLIT LAYOUT */}
      <style>
        {`
          /* Main Layout Container for Overview */
          .overview-layout {
            display: flex;
            gap: 20px;
            align-items: flex-start; /* Keeps columns distinct height-wise or stretch if needed */
          }

          /* Left Column: The 5 Tech Metrics (Stacked 5 rows, 1 col) */
          .tech-stack {
            width: 350px; /* Fixed width for the "Sidebar" feel */
            display: flex;
            flex-direction: column;
            gap: 10px;
            flex-shrink: 0;
          }

          /* Right Column: User Metadata */
          .user-panel {
            flex: 1; /* Takes remaining width */
            display: flex;
            flex-direction: column;
            height: 100%; /* Tries to fill height */
          }

          .grid-code-block {
            background-color: #f4f4f4;
            padding: 8px 10px;
            border: 1px dashed #999;
            white-space: pre-wrap;
            line-height: 1.3;
            font-size: 12px;
          }

          .table-responsive {
            max-height: 400px;
            overflow-y: auto;
            border: 1px solid #ddd;
            margin-bottom: 20px;
          }

          .table-responsive::-webkit-scrollbar {
            width: 8px;
          }

          .table-responsive::-webkit-scrollbar-track {
            background: #f1f1f1;
          }

          .table-responsive::-webkit-scrollbar-thumb {
            background: #888;
          }

          .table-responsive::-webkit-scrollbar-thumb:hover {
            background: #555;
          }

          .metadata-block {
             background-color: #fff;
             border: 2px solid #000;
             padding: 20px;
             height: 100%; /* Fill the flex parent */
             box-sizing: border-box;
          }

          /* Responsive Breakpoint */
          @media (max-width: 900px) {
            .overview-layout {
              flex-direction: column;
            }
            .tech-stack {
              width: 100%;
            }
            .user-panel {
              width: 100%;
            }
          }
        `}
      </style>

      {/* HEADER */}
      <div style={styles.header}>
        <h1>Index of /devices/{device.serial_number}</h1>
        <p>Parent Directory: <a href="#" onClick={(e) => { e.preventDefault(); navigate('/devices'); }} style={styles.link}>../devices</a></p>
      </div>

      <div style={styles.divider}></div>

      {error && <div style={styles.error}>*** ERROR: {error} ***</div>}

      {/* STATUS BANNER */}
      <div style={styles.statusBanner}>
        <div style={styles.statusRow}>
           <span>STATUS: </span>
           {device.status === 'ONLINE' ? (
             <span style={{color: 'green', fontWeight: 'bold'}}>[ ONLINE / NORMAL ]</span>
           ) : (
             <span style={{color: 'red', fontWeight: 'bold'}}>[ OFFLINE / CRITICAL ]</span>
           )}
        </div>
        
        {alerts && alerts.length > 0 && (
          <div style={{marginTop: '5px', color: 'red'}}>
            {alerts.map((alert: any, i: number) => (
              <div key={i}>&gt;&gt; SYSTEM ALERT: {alert.alert_description || alert.toUpperCase()}</div>
            ))}
          </div>
        )}
      </div>

      {/* TABS */}
      <div style={styles.tabBar}>
        <button onClick={() => setActiveTab('overview')} style={activeTab === 'overview' ? styles.activeTab : styles.tab}>[ ./overview.conf ]</button>
        <button onClick={() => setActiveTab('history')} style={activeTab === 'history' ? styles.activeTab : styles.tab}>[ ./history.log ]</button>
        <button onClick={() => setActiveTab('alerts')} style={activeTab === 'alerts' ? styles.activeTab : styles.tab}>[ ./alerts.log ({alerts.length}) ]</button>
      </div>

      {/* CONTENT AREA */}
      <div style={styles.content}>
        
        {activeTab === 'overview' && (
          <div className="overview-layout">
            
            {/* --- LEFT COLUMN: 5 ROWS, 1 COLUMN STACK --- */}
            <div className="tech-stack">
              
              {/* 1. HARDWARE */}
              <div>
                <h3 style={styles.sectionTitle}>HARDWARE</h3>
                <div className="grid-code-block">
                  {device && device.battery_level !== null && device.battery_level !== undefined ? (
                    <>
                      <div style={styles.kvRow}><span style={styles.key}>BATT</span><span style={styles.val}>{renderProgressBar(device.battery_level)} {device.battery_level}%</span></div>
                      <div style={styles.kvRow}><span style={styles.key}>STATUS</span><span style={styles.val}>{device.status}</span></div>
                      <div style={styles.kvRow}><span style={styles.key}>UPDATED</span><span style={styles.val}>{device.last_updated ? new Date(device.last_updated).toLocaleString() : 'PENDING'}</span></div>
                    </>
                  ) : <div style={{color: '#666'}}>AWAITING_FIRST_BATTERY_READING...</div>}
                </div>
              </div>

              {/* 2. SENSORS */}
              <div>
                <h3 style={styles.sectionTitle}>SENSORS</h3>
                <div className="grid-code-block">
                  {sensors && Array.isArray(sensors) && sensors.length > 0 ? (
                    <>
                      <div style={styles.kvRow}><span style={styles.key}>OBSTACLE</span><span style={styles.val}>READING</span></div>
                      <div style={styles.kvRow}><span style={styles.key}>WATER</span><span style={styles.val}>READING</span></div>
                      <div style={styles.kvRow}><span style={styles.key}>VIBRATION</span><span style={styles.val}>READING</span></div>
                    </>
                  ) : <div style={{color: '#666'}}>AWAITING_SENSOR_DATA...</div>}
                </div>
              </div>

              {/* 3. REFLECTOR */}
              <div>
                <h3 style={styles.sectionTitle}>REFLECTOR</h3>
                <div className="grid-code-block">
                  {nightReflector ? (
                    <>
                      <div style={styles.kvRow}><span style={styles.key}>STATE</span><span style={styles.val}>{nightReflector.indicator}</span></div>
                      <div style={styles.kvRow}><span style={styles.key}>BRIGHTNESS</span><span style={styles.val}>{nightReflector.brightness || 'AUTO'}</span></div>
                    </>
                  ) : <div>NO_DATA</div>}
                </div>
              </div>

              {/* 4. GSM */}
              <div>
                <h3 style={styles.sectionTitle}>GSM_MODEM</h3>
                <div className="grid-code-block">
                  {gsmStatus ? (
                    <>
                      <div style={styles.kvRow}><span style={styles.key}>NETWORK</span><span style={styles.val}>{gsmStatus.indicator}</span></div>
                      <div style={styles.kvRow}><span style={styles.key}>SIGNAL</span><span style={styles.val}>{gsmStatus.signal}</span></div>
                    </>
                  ) : <div>NO_DATA</div>}
                </div>
              </div>

              {/* 5. LOCATION */}
              <div>
                <h3 style={styles.sectionTitle}>GEOLOCATION</h3>
                <div className="grid-code-block">
                  {location ? (
                    <>
                      <div style={styles.kvRow}><span style={styles.key}>ACCURACY</span><span style={styles.val}>{location.accuracy}m</span></div>
                      <div style={styles.kvRow}><span style={styles.key}>LAT/LNG</span><span style={styles.val}>[REDACTED]</span></div>
                      <div style={styles.kvRow}><span style={styles.key}>UPDATED</span><span style={styles.val}>{new Date(location.last_update).toLocaleTimeString()}</span></div>
                    </>
                  ) : <div>NO_DATA</div>}
                </div>
              </div>

            </div>

            {/* --- RIGHT COLUMN: USER METADATA (FULL HEIGHT) --- */}
            <div className="user-panel">
              <h3 style={styles.sectionTitle}>USER_METADATA_REGISTRY</h3>
              <div className="metadata-block">

                 {/* CAREGIVER */}
                <div style={{marginBottom: '25px'}}>
                  <div style={{borderBottom: '1px solid #000', marginBottom: '10px', fontWeight: 'bold', paddingBottom: '5px'}}>
                    01. ACCOUNT_HOLDER
                  </div>
                  <div style={styles.kvRowWide}><span style={styles.key}>NAME        :</span> {user?.display_name || 'N/A'}</div>
                  <div style={styles.kvRowWide}><span style={styles.key}>EMAIL       :</span> {user?.email || 'N/A'}</div>
                  <div style={styles.kvRowWide}><span style={styles.key}>PHONE       :</span> {user?.phone_number || 'N/A'}</div>
                  <div style={styles.kvRowWide}><span style={styles.key}>RELATIONSHIP:</span> {user?.relationship || 'N/A'}</div>
                </div>
                
                {/* BLIND PERSON */}
                <div style={{marginBottom: '25px'}}>
                  <div style={{borderBottom: '1px solid #000', marginBottom: '10px', fontWeight: 'bold', paddingBottom: '5px'}}>
                    02. DEVICE_HOLDER
                  </div>
                  <div style={styles.kvRowWide}><span style={styles.key}>FULL_NAME   :</span> {user?.blind_full_name || 'N/A'}</div>
                  <div style={styles.kvRowWide}><span style={styles.key}>AGE         :</span> {user?.blind_age || 'N/A'}</div>
                  <div style={styles.kvRowWide}><span style={styles.key}>CONTACT_NUM :</span> {user?.blind_phone_number || 'N/A'}</div>
                  <div style={styles.kvRowWide}><span style={styles.key}>DEVICE_ID   :</span> {device?.device_id || 'N/A'}</div>
                </div>

                {/* EMERGENCY */}
                <div>
                  <div style={{borderBottom: '1px solid #000', marginBottom: '10px', fontWeight: 'bold', paddingBottom: '5px'}}>
                    03. EMERGENCY_CONTACT
                  </div>
                  {!user ? (
                    <div style={{color: '#666', fontStyle: 'italic'}}>&gt;&gt; NO USER ASSIGNED TO DEVICE</div>
                  ) : (
                     <div style={{color: 'red', fontWeight: 'bold'}}>&gt;&gt; WARNING: NO CONTACT CONFIGURED</div>
                  )}
                </div>

                <div style={{marginTop: 'auto', paddingTop: '40px', fontSize: '11px', color: '#666', borderTop: '1px dotted #999'}}>
                  Last Record Update: {new Date().toISOString()} | checksum: {Math.random().toString(36).substring(7)}
                </div>

              </div>
            </div>

          </div>
        )}

        {/* --- HISTORY TAB --- */}
        {activeTab === 'history' && (
          <div>
            <h3 style={styles.sectionTitle}>cat /var/log/device_history | tail -n 24</h3>
            <div className="table-responsive">
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>TIMESTAMP</th>
                    <th style={styles.th}>BATT</th>
                    <th style={styles.th}>WIFI</th>
                    <th style={styles.th}>GPS</th>
                    <th style={styles.th}>RAM</th>
                  </tr>
                </thead>
                <tbody>
                  {history.length > 0 ? history.map((record, idx) => (
                    <tr key={idx}>
                      <td style={styles.td}>{new Date(record.timestamp).toLocaleString()}</td>
                      <td style={styles.td}>{record.battery_level}%</td>
                      <td style={styles.td}>{record.wifi_rssi}</td>
                      <td style={styles.td}>{record.gps_satellites}</td>
                      <td style={styles.td}>{record.free_ram ? Math.round(record.free_ram/1024) + 'K' : '-'}</td>
                    </tr>
                  )) : <tr><td colSpan={5} style={styles.td}>Log file empty.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- ALERTS TAB --- */}
        {activeTab === 'alerts' && (
          <div>
             <h3 style={styles.sectionTitle}>grep "ALERT" /var/log/syslog</h3>
             {alerts.length === 0 ? (
               <div style={{...styles.codeBlock, padding: '20px'}}>No active alerts found. System nominal.</div>
             ) : (
               <div className="table-responsive">
                 <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>SEVERITY</th>
                        <th style={styles.th}>TYPE</th>
                        <th style={styles.th}>MESSAGE</th>
                        <th style={styles.th}>TIMESTAMP</th>
                        <th style={styles.th}>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alerts.map((alert, idx) => (
                        <tr key={idx} style={{backgroundColor: alert.severity === 'critical' ? '#fff0f0' : 'transparent'}}>
                          <td style={styles.td}>
                            {alert.severity === 'critical' ? (
                              <span style={{color: 'red', fontWeight: 'bold'}}>CRITICAL</span>
                            ) : (
                              <span style={{color: '#b8860b', fontWeight: 'bold'}}>WARNING</span>
                            )}
                          </td>
                          <td style={styles.td}>{alert.alert_type}</td>
                          <td style={styles.td}>{alert.message}</td>
                          <td style={styles.td}>{new Date(alert.created_at).toLocaleString()}</td>
                          <td style={styles.td}>
                            <button onClick={() => handleAcknowledgeAlert(alert.alert_id)} style={styles.cmdBtn}>
                              [ ACK ]
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                 </table>
               </div>
             )}
          </div>
        )}

      </div>

      <div style={styles.divider}></div>
      <div style={styles.footer}>
        END_OF_FILE
      </div>
    </div>
  );
};

// TERMINAL / FTP STYLES
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    fontFamily: '"Consolas", "Courier New", monospace',
    padding: '20px',
    backgroundColor: '#fff',
    color: '#000',
    minHeight: '100vh',
    fontSize: '13px',
  },
  header: { marginBottom: '20px', wordBreak: 'break-all' },
  link: { color: '#0000EE', textDecoration: 'underline', cursor: 'pointer', background: 'none', border: 'none', padding: 0, font: 'inherit' },
  divider: { borderBottom: '1px solid #000', margin: '20px 0' },
  
  statusBanner: {
    padding: '10px',
    border: '1px solid #000',
    marginBottom: '20px',
    backgroundColor: '#f9f9f9',
  },
  statusRow: { fontSize: '14px' },
  
  tabBar: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    borderBottom: '1px solid #000',
    paddingBottom: '10px',
    flexWrap: 'wrap',
  },
  tab: {
    background: 'none',
    border: 'none',
    fontFamily: 'inherit',
    cursor: 'pointer',
    color: '#0000EE',
    fontSize: '13px',
  },
  activeTab: {
    background: 'none',
    border: 'none',
    fontFamily: 'inherit',
    cursor: 'pointer',
    color: '#000',
    fontWeight: 'bold',
    textDecoration: 'underline',
    fontSize: '13px',
  },
  
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 'bold',
    marginBottom: '5px',
    textDecoration: 'underline',
  },
  
  kvRow: {
    display: 'flex',
    justifyContent: 'space-between',
    borderBottom: '1px solid #eee',
    marginBottom: '2px',
  },
  kvRowWide: {
    marginBottom: '4px',
    borderBottom: '1px solid #eee',
    paddingBottom: '1px',
    display: 'flex',
  },
  key: { fontWeight: 'bold', marginRight: '10px', minWidth: '80px' },
  val: { textAlign: 'right' },
  
  table: { width: '100%', borderCollapse: 'collapse', minWidth: '600px', position: 'relative' },
  th: { textAlign: 'left', borderBottom: '1px solid #000', padding: '5px', position: 'sticky', top: 0, backgroundColor: '#fff', zIndex: 10 },
  td: { padding: '5px', borderBottom: '1px solid #eee', verticalAlign: 'top' },
  
  cmdBtn: {
    background: 'none', border: 'none',
    color: '#0000EE', fontFamily: 'inherit',
    cursor: 'pointer', padding: 0, fontWeight: 'bold'
  },
  
  error: { color: 'red', fontWeight: 'bold', marginBottom: '10px' },
  footer: { fontStyle: 'italic', color: '#666' }
};

export default DeviceDetailPage;