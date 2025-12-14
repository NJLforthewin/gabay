import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { deviceApi } from '../services/api';

const DeviceManagementPage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmModal, setConfirmModal] = useState<{ visible: boolean; action: string; deviceId?: string; title: string; message: string }>({
    visible: false,
    action: '',
    deviceId: '',
    title: '',
    message: ''
  });

  const fetchDevices = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await deviceApi.listDevices(token!);
      setDevices(response.data.devices);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch devices');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const handleActivate = async (deviceId: string) => {
    setConfirmModal({
      visible: true,
      action: 'activate',
      deviceId,
      title: '✓ ACTIVATE DEVICE',
      message: `CONFIRM: Activate device ${deviceId} and enable all monitoring functions?`
    });
  };

  const handleDeactivate = async (deviceId: string) => {
    setConfirmModal({
      visible: true,
      action: 'deactivate',
      deviceId,
      title: '⚠️ DEACTIVATE DEVICE',
      message: `WARNING: Deactivating device ${deviceId} will stop all monitoring. Continue?`
    });
  };

  const executeConfirmedAction = async () => {
    const { action, deviceId } = confirmModal;
    if (!deviceId) return;

    try {
      if (action === 'activate') {
        await deviceApi.activateDevice(token!, deviceId);
      } else if (action === 'deactivate') {
        await deviceApi.deactivateDevice(token!, deviceId);
      }
      fetchDevices();
      setConfirmModal({ visible: false, action: '', deviceId: '', title: '', message: '' });
    } catch (err: any) {
      setError(err.response?.data?.message || `Failed to ${action} device`);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1>Index of /admin/devices</h1>
        <p>Parent Directory: <a href="/dashboard" style={styles.link}>../dashboard</a></p>
      </div>

      <div style={styles.divider}></div>

      {error && <div style={styles.error}>ERROR: {error}</div>}
      {loading && <div style={styles.loading}>READING DATABASE...</div>}

      <div className="table-responsive">
        <table style={styles.table}>
          <thead>
            <tr style={styles.headerRow}>
              <th style={styles.th}>DEVICE_ID</th>
              <th style={styles.th}>SERIAL_NO</th>
              <th style={styles.th}>STATUS</th>
              <th style={styles.th}>PERMISSIONS/ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((device, idx) => {
              const isActive = device.is_active?.data?.[0];
              return (
                <tr key={`${device.device_id}-${idx}`} style={styles.row}>
                  <td style={styles.td}>{device.device_id}</td>
                  <td style={styles.td}>{device.serial_number}</td>
                  <td style={styles.td}>
                    {isActive ? (
                      <span style={{color: 'green'}}>ACTIVE</span>
                    ) : (
                      <span style={{color: 'red'}}>OFFLINE</span>
                    )}
                  </td>
                  <td style={styles.td}>
                    <button 
                      onClick={() => navigate(`/devices/${device.device_id}/details`)} 
                      style={styles.actionBtn}
                    >
                      [ VIEW_STATUS ]
                    </button>
                    {isActive ? (
                      <button 
                        onClick={() => handleDeactivate(device.device_id)} 
                        style={styles.actionBtnDestructive}
                      >
                        [ KILL_SIGNAL ]
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleActivate(device.device_id)} 
                        style={styles.actionBtn}
                      >
                        [ ACTIVATE ]
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={styles.footer}>{devices.length} Objects found.</div>

      {/* CONFIRMATION MODAL */}
      {confirmModal.visible && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalTitle}>{confirmModal.title}</div>
            <div style={styles.modalMessage}>{confirmModal.message}</div>
            <div style={styles.modalButtons}>
              <button
                onClick={() => setConfirmModal({ visible: false, action: '', deviceId: '', title: '', message: '' })}
                style={styles.modalCancel}
              >
                [ CANCEL ]
              </button>
              <button
                onClick={executeConfirmedAction}
                style={styles.modalConfirm}
              >
                [ CONFIRM ]
              </button>
            </div>
          </div>
        </div>
      )}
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
  header: { marginBottom: '20px' },
  link: { color: '#0000EE', textDecoration: 'underline', cursor: 'pointer' },
  divider: { borderBottom: '1px solid #000', marginBottom: '20px' },
  error: { color: 'red', fontWeight: 'bold', marginBottom: '10px' },
  loading: { marginBottom: '10px', fontStyle: 'italic' },
  table: { width: '100%', borderCollapse: 'collapse', minWidth: '600px' },
  headerRow: { borderBottom: '1px solid #000' },
  th: { textAlign: 'left', padding: '5px 10px 5px 0', fontWeight: 'bold' },
  row: {},
  td: { padding: '8px 10px 8px 0', verticalAlign: 'top' },
  actionBtn: { background: 'none', border: 'none', color: '#0000EE', fontFamily: 'inherit', cursor: 'pointer', padding: 0, textDecoration: 'none', marginRight: '10px', fontSize: '13px', fontWeight: 'bold' },
  actionBtnDestructive: { background: 'none', border: 'none', color: '#aa0000', fontFamily: 'inherit', cursor: 'pointer', padding: 0, textDecoration: 'none', marginRight: '10px', fontSize: '13px', fontWeight: 'bold' },
  footer: { marginTop: '20px', borderTop: '1px solid #000', paddingTop: '10px', fontStyle: 'italic', color: '#666' },
  
  // Modal Styles
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  modal: {
    backgroundColor: '#fff',
    border: '2px solid #000',
    padding: '30px',
    borderRadius: '4px',
    maxWidth: '500px',
    width: '90%',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)',
  },
  modalTitle: {
    fontSize: '16px',
    fontWeight: 'bold',
    marginBottom: '15px',
    color: '#000',
    borderBottom: '1px solid #ddd',
    paddingBottom: '10px',
  },
  modalMessage: {
    fontSize: '14px',
    marginBottom: '25px',
    lineHeight: '1.5',
    color: '#333',
  },
  modalButtons: {
    display: 'flex',
    gap: '15px',
    justifyContent: 'flex-end',
  },
  modalCancel: {
    padding: '8px 20px',
    border: '1px solid #999',
    backgroundColor: '#f5f5f5',
    color: '#000',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '13px',
    fontWeight: 'bold',
    borderRadius: '3px',
  },
  modalConfirm: {
    padding: '8px 20px',
    border: '1px solid #000',
    backgroundColor: '#000',
    color: '#fff',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '13px',
    fontWeight: 'bold',
    borderRadius: '3px',
  }
};

export default DeviceManagementPage;