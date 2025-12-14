import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { systemApi } from '../services/api';

const SystemOverviewPage: React.FC = () => {
  const { token } = useAuth();
  const [overview, setOverview] = useState<any>(null);
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [debugInfo, setDebugInfo] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setDebugInfo('');
    try {
      console.log('[System] Fetching system overview...');
      const overviewRes = await systemApi.getOverview(token!);
      console.log('[System] Overview response:', overviewRes.data);
      
      setOverview(overviewRes.data.overview);
      setHealth(overviewRes.data.overview);
      
      try {
        const auditRes = await systemApi.getAuditLog(token!);
        console.log('[System] Audit response:', auditRes.data);
        setAuditLog(auditRes.data.audit_log || []);
      } catch (auditErr) {
        console.warn('[System] Audit log fetch failed:', auditErr);
      }
      
      setDebugInfo('Data loaded successfully');
    } catch (err: any) {
      console.error('[System] Error fetching data:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to fetch system data';
      setDebugInfo(`Error: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1>Index of /admin/system_overview</h1>
        <p>Parent Directory: <a href="/dashboard" style={styles.link}>../dashboard</a></p>
      </div>

      <div style={styles.divider}></div>

      {loading && <div className="blink" style={{color: '#0000EE', marginBottom: 10}}>FETCHING SYSTEM LOGS...</div>}
      {debugInfo && <div style={{color: '#666', marginBottom: 10, fontSize: '11px'}}>{debugInfo}</div>}
      
      <div style={styles.grid}>
        {/* LEFT COLUMN: CONFIG/STATS */}
        <div style={styles.column}>
          <h3>./system_stats.conf</h3>
          <div style={styles.codeBlock}>
            {overview && overview.devices ? (
              <>
                <div># Global Counters</div>
                <div>TOTAL_DEVICES = {overview.devices?.total_devices || 0}</div>
                <div>ACTIVE_NODES  = <span style={{color: 'green'}}>{overview.devices?.active_devices || 0}</span></div>
                <div>DEAD_NODES    = <span style={{color: 'red'}}>{overview.devices?.inactive_devices || 0}</span></div>
                <br/>
                <div># User Registry</div>
                <div>TOTAL_USERS   = {overview.users?.total_users || 0}</div>
                <div>VERIFIED      = {overview.users?.verified_users || 0}</div>
                <div>ROOT_ADMINS   = {overview.users?.admin_users || 0}</div>
                <div>ARCHIVED      = <span style={{color: 'orange'}}>{overview.users?.archived_users || 0}</span></div>
              </>
            ) : 'Loading or no data...'}
          </div>

          <h3>./health_check.sh</h3>
          <div style={styles.codeBlock}>
             {health && health.systemHealth ? (
               <>
                <div>SERVER_TIME : {new Date(health.systemHealth?.timestamp).toISOString()}</div>
                <div>DB_STATUS   : <span style={{backgroundColor: health.systemHealth?.database === 'healthy' ? 'green' : 'red', color: 'white', padding: '0 4px'}}>{health.systemHealth?.database?.toUpperCase() || 'UNKNOWN'}</span></div>
                <div>API_GATEWAY : <span style={{color: 'green'}}>RUNNING</span></div>
               </>
             ) : 'Probe failed or loading...'}
          </div>
        </div>

        {/* RIGHT COLUMN: AUDIT LOG */}
        <div style={styles.column}>
          <h3>./audit.log --tail</h3>
          <div style={styles.logContainer}>
            <div className="table-responsive">
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>TIMESTAMP</th>
                    <th style={styles.th}>ADMIN</th>
                    <th style={styles.th}>ACTION</th>
                    <th style={styles.th}>TARGET</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLog && auditLog.length > 0 ? auditLog.map((log, idx) => (
                    <tr key={`${log.id}-${idx}`}>
                      <td style={styles.td}>{new Date(log.timestamp).toLocaleTimeString()}</td>
                      <td style={styles.td}>uid:{log.admin_user_id}</td>
                      <td style={styles.td}>{log.action.toUpperCase()}</td>
                      <td style={styles.td}>{log.target_type}:{log.target_id}</td>
                    </tr>
                  )) : <tr><td colSpan={4}>Empty log file.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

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
  link: { color: '#0000EE', textDecoration: 'underline' },
  divider: { borderBottom: '1px solid #000', margin: '20px 0' },
  grid: { display: 'flex', flexWrap: 'wrap', gap: '40px' },
  column: { flex: '1 1 300px', minWidth: 0 },
  codeBlock: {
    backgroundColor: '#f4f4f4',
    padding: '15px',
    border: '1px dashed #999',
    marginBottom: '20px',
    whiteSpace: 'pre-wrap', // Wraps long text
    wordBreak: 'break-word',
    lineHeight: '1.5',
  },
  logContainer: {
    border: '1px solid #ccc',
    padding: '10px',
    height: '400px',
    overflowY: 'auto',
  },
  table: { width: '100%', borderCollapse: 'collapse', minWidth: '400px' },
  th: { textAlign: 'left', borderBottom: '1px solid #000', padding: '5px' },
  td: { padding: '5px', borderBottom: '1px solid #eee' },
};

export default SystemOverviewPage;