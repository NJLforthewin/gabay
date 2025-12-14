import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { deviceApi, userApi, systemApi } from '../services/api';
import { useNavigate } from 'react-router-dom';

const DashboardPage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [devices, setDevices] = useState<any[]>([]);
  const [filteredDevices, setFilteredDevices] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      console.log('[Dashboard] Fetching stats with token:', token);
      const [devicesRes, usersRes, overviewRes] = await Promise.all([
        deviceApi.listDevices(token!),
        userApi.getUserStats(token!),
        systemApi.getOverview(token!)
      ]);

      console.log('[Dashboard] Devices response:', devicesRes.data);
      console.log('[Dashboard] Users response:', usersRes.data);
      console.log('[Dashboard] Overview response:', overviewRes.data);

      const deviceList = devicesRes.data?.devices || [];
      setDevices(deviceList);
      setFilteredDevices(deviceList);

      const combinedStats = {
        devices: devicesRes.data?.stats || {},
        users: usersRes.data?.stats || {},
        overview: {
          total_devices: deviceList.length || 0,
          active_devices: deviceList.filter((d: any) => d.is_active?.data?.[0]).length || 0,
          inactive_devices: deviceList.filter((d: any) => !d.is_active?.data?.[0]).length || 0,
          total_users: usersRes.data?.stats?.total_users || 0,
          verified_users: usersRes.data?.stats?.verified_count || 0,
          admin_users: usersRes.data?.stats?.admin_count || 0,
          archived_users: overviewRes.data?.overview?.users?.archived_users || 0
        }
      };
      console.log('[Dashboard] Combined stats:', combinedStats);
      setStats(combinedStats);
    } catch (err: any) {
      console.error('[Dashboard] Error fetching stats:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to fetch dashboard data';
      setError(errorMsg);
      setStats(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (token) {
      console.log('[Dashboard] useEffect triggered, fetching stats');
      fetchStats();
    }
  }, [token]);

  // Search handler - search by device serial, user name, email, phone, caregiver info
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredDevices(devices);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = devices.filter((device: any) => {
      const serialMatch = device.serial_number?.toLowerCase().includes(query);
      const userMatch = device.user_name?.toLowerCase().includes(query);
      const emailMatch = device.email?.toLowerCase().includes(query);
      const phoneMatch = device.phone_number?.toLowerCase().includes(query);
      const caregiverMatch = device.caregiver_name?.toLowerCase().includes(query) ||
                             device.caregiver_phone?.toLowerCase().includes(query);
      
      return serialMatch || userMatch || emailMatch || phoneMatch || caregiverMatch;
    });

    setFilteredDevices(filtered);
  }, [searchQuery, devices]);

  if (loading) {
    return (
      <div style={{ ...styles.container, justifyContent: 'center', alignItems: 'center', display: 'flex' }}>
        <span className="blinking-cursor">CONNECTING TO HOST...</span>
      </div>
    );
  }

  const timestamp = new Date().toISOString().split('T')[0] + ' ' + new Date().toLocaleTimeString();

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>Index of /root/dashboard</div>
        <div style={{ fontSize: '12px', marginTop: '4px' }}>Server Time: {timestamp}</div>
      </div>

      <div style={styles.divider}></div>

      {error && <div style={{ color: 'red', marginBottom: '15px' }}>ERROR: {error}</div>}

      {/* SEARCH SECTION */}
      <div style={styles.searchSection}>
        <label htmlFor="deviceSearch" style={styles.searchLabel}>Search Devices:</label>
        <input
          id="deviceSearch"
          type="text"
          placeholder="Search by serial number, user name, email, phone, or caregiver info..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={styles.searchInput}
        />
        <div style={styles.searchHint}>
          ({filteredDevices.length} of {devices.length} devices found)
        </div>
      </div>

      <div style={styles.divider}></div>

      <div style={styles.contentWrapper}>
        {/* LEFT COLUMN */}
        <div style={styles.section}>
          <div style={styles.sectionHeader}>SYSTEM_STATUS.LOG</div>
          
          {loading ? (
            <div style={styles.logBox}>LOADING DATA...</div>
          ) : stats && stats.overview ? (
            <div style={styles.logBox}>
              <div style={styles.logRow}>
                <span style={styles.logKey}>TOTAL_DEVICES......</span>
                <span style={styles.logVal}>{stats.overview.total_devices || 0}</span>
              </div>
              <div style={styles.logRow}>
                <span style={styles.logKey}>   [+] ACTIVE......</span>
                <span style={{...styles.logVal, color: '#008000'}}>{stats.overview.active_devices || 0}</span>
              </div>
              <div style={styles.logRow}>
                <span style={styles.logKey}>   [-] INACTIVE....</span>
                <span style={{...styles.logVal, color: '#aa0000'}}>{stats.overview.inactive_devices || 0}</span>
              </div>
              <br/>
              <div style={styles.logRow}>
                <span style={styles.logKey}>TOTAL_USERS........</span>
                <span style={styles.logVal}>{stats.overview.total_users || 0}</span>
              </div>
              <div style={styles.logRow}>
                <span style={styles.logKey}>   [+] VERIFIED....</span>
                <span style={{...styles.logVal, color: '#008000'}}>{stats.overview.verified_users || 0}</span>
              </div>
              <div style={styles.logRow}>
                <span style={styles.logKey}>   [*] ADMINS......</span>
                <span style={styles.logVal}>{stats.overview.admin_users || 0}</span>
              </div>
              <div style={styles.logRow}>
                <span style={styles.logKey}>   [X] ARCHIVED....</span>
                <span style={{...styles.logVal, color: '#ff8800'}}>{stats.overview.archived_users || 0}</span>
              </div>
              <br/>
              <div style={styles.logRow}>
                <span style={styles.logKey}>UPTIME_CHECK.......</span>
                <span style={{...styles.logVal, color: '#008000'}}>OK</span>
              </div>
            </div>
          ) : (
             <div style={styles.logBox}>No data available. {error ? `Error: ${error}` : ''}</div>
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div style={styles.section}>
          <div style={styles.sectionHeader}>DEVICE_SEARCH_RESULTS</div>
          
          {searchQuery && filteredDevices.length > 0 ? (
            <div className="table-responsive">
              <table style={styles.deviceTable}>
                <thead>
                  <tr>
                    <th style={styles.th}>SERIAL</th>
                    <th style={styles.th}>USER</th>
                    <th style={styles.th}>EMAIL</th>
                    <th style={styles.th}>PHONE</th>
                    <th style={styles.th}>STATUS</th>
                    <th style={styles.th}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevices.map((device: any, idx: number) => (
                    <tr key={idx}>
                      <td style={styles.td}>{device.serial_number}</td>
                      <td style={styles.td}>{device.user_name || 'N/A'}</td>
                      <td style={styles.td}>{device.email || 'N/A'}</td>
                      <td style={styles.td}>{device.phone_number || 'N/A'}</td>
                      <td style={styles.td}>
                        {device.is_active?.data?.[0] ? (
                          <span style={{ color: 'green' }}>ACTIVE</span>
                        ) : (
                          <span style={{ color: 'red' }}>OFFLINE</span>
                        )}
                      </td>
                      <td style={styles.td}>
                        <button 
                          onClick={() => navigate(`/devices/${device.device_id}/details`)}
                          style={styles.viewBtn}
                        >
                          [VIEW]
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : searchQuery && filteredDevices.length === 0 ? (
            <div style={styles.logBox}>NO RESULTS FOUND</div>
          ) : (
            <div style={styles.logBox}>
              <div>Use search field to find devices by:</div>
              <div>• Device Serial Number</div>
              <div>• User Name (Blind Person)</div>
              <div>• User Email</div>
              <div>• User Phone Number</div>
              <div>• Caregiver Information</div>
            </div>
          )}
        </div>
      </div>
      
      <div style={styles.divider}></div>
      <div style={styles.footer}>
        Apache/2.4.41 (Ubuntu) Server at localhost Port 80
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    fontFamily: '"Consolas", "Monaco", "Lucida Console", monospace',
    fontSize: '13px',
    backgroundColor: '#ffffff',
    color: '#000000',
    padding: '20px',
    minHeight: '100vh',
    boxSizing: 'border-box',
    width: '100%',
  },
  header: {
    fontSize: '24px',
    fontWeight: 'bold',
    marginBottom: '10px',
    wordBreak: 'break-all',
  },
  divider: {
    borderBottom: '1px solid #999',
    margin: '15px 0',
  },
  searchSection: {
    marginBottom: '15px',
  },
  searchLabel: {
    fontWeight: 'bold',
    marginRight: '10px',
  },
  searchInput: {
    width: '100%',
    padding: '8px 10px',
    fontSize: '13px',
    fontFamily: 'inherit',
    border: '1px solid #999',
    borderRadius: '3px',
    boxSizing: 'border-box',
    marginTop: '5px',
    marginBottom: '5px',
  },
  searchHint: {
    fontSize: '11px',
    color: '#666',
    fontStyle: 'italic',
  },
  contentWrapper: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '40px',
  },
  section: {
    flex: '1 1 300px',
    minWidth: '0',
  },
  sectionHeader: {
    fontWeight: 'bold',
    marginBottom: '10px',
    textDecoration: 'underline',
  },
  logBox: {
    backgroundColor: '#f5f5f5',
    padding: '15px',
    border: '1px solid #ddd',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  logRow: {
    display: 'flex',
    marginBottom: '2px',
    flexWrap: 'wrap',
  },
  logKey: {
    marginRight: '10px',
  },
  logVal: {
    fontWeight: 'bold',
  },
  dirTable: {
    width: '100%',
    borderCollapse: 'collapse',
    minWidth: '500px',
  },
  deviceTable: {
    width: '100%',
    borderCollapse: 'collapse',
    minWidth: '600px',
  },
  th: {
    textAlign: 'left',
    borderBottom: '1px solid #000',
    padding: '5px 10px 5px 0',
    fontWeight: 'bold',
  },
  td: {
    padding: '8px 10px 8px 0',
  },
  viewBtn: {
    background: 'none',
    border: 'none',
    color: '#0000EE',
    fontFamily: 'inherit',
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'none',
    fontSize: '13px',
    fontWeight: 'bold',
  },
  link: {
    color: '#0000EE',
    textDecoration: 'none',
    fontWeight: 'bold',
  },
  footer: {
    fontStyle: 'italic',
    fontSize: '11px',
    color: '#666',
  }
};

export default DashboardPage;