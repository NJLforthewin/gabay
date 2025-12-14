import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../services/api';

const UserManagementPage: React.FC = () => {
  const { token } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirmModal, setConfirmModal] = useState<{ visible: boolean; action: string; userId?: string; title: string; message: string }>({
    visible: false,
    action: '',
    userId: '',
    title: '',
    message: ''
  });

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      console.log('[Admin] Fetching users with token:', token);
      const response = await userApi.listUsers(token!);
      console.log('[Admin] Users response:', response.data);
      
      if (response.data && response.data.users) {
        setUsers(response.data.users);
        console.log('[Admin] Users set:', response.data.users.length, 'users');
      } else {
        console.warn('[Admin] No users in response:', response.data);
        setUsers([]);
      }
    } catch (err: any) {
      console.error('[Admin] Error fetching users:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to fetch users';
      setError(errorMsg);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (userId: string) => {
    if(!window.confirm('CONFIRM: Verify this user?')) return;
    try {
      await userApi.verifyUser(token!, userId);
      fetchUsers();
    } catch (err: any) {
      setError('Error verifying user');
    }
  };

  const handleDeactivate = async (userId: string) => {
    setConfirmModal({
      visible: true,
      action: 'deactivate',
      userId,
      title: '⚠️ DEACTIVATE USER',
      message: 'WARNING: Deactivating this user will prevent them from accessing the system. Continue?'
    });
  };

  const handleActivate = async (userId: string) => {
    setConfirmModal({
      visible: true,
      action: 'activate',
      userId,
      title: '✓ REACTIVATE USER',
      message: 'CONFIRM: Reactivate this user and restore system access?'
    });
  };

  const handleDelete = async (userId: string) => {
    setConfirmModal({
      visible: true,
      action: 'delete',
      userId,
      title: '🗑️ DELETE USER',
      message: 'WARNING: Soft delete will mark user for deletion. They have 30 days to be restored before permanent deletion. Continue?'
    });
  };

  const executeConfirmedAction = async () => {
    const { action, userId } = confirmModal;
    if (!userId) return;

    try {
      if (action === 'deactivate') {
        console.log('[Admin] Deactivating user:', userId);
        await userApi.deactivateUser(token!, userId);
      } else if (action === 'activate') {
        console.log('[Admin] Activating user:', userId);
        await userApi.activateUser(token!, userId);
      } else if (action === 'delete') {
        console.log('[Admin] Soft deleting user:', userId);
        await userApi.deleteUser(token!, userId);
        setError('User marked for deletion. Check /admin/archived-users for restoration options.');
      }
      fetchUsers();
      setConfirmModal({ visible: false, action: '', userId: '', title: '', message: '' });
    } catch (err: any) {
      setError(`Error ${action}ing user`);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  // Separate users by status (ACTIVE and DEACTIVATED only)
  // For ARCHIVED users, see /admin/archived-users page
  const adminUsers = users.filter(u => u.user_type === 'super_admin');
  const activeUsers = users.filter(u => u.user_type !== 'super_admin' && u.is_active === 1 && u.deleted_at === null);
  const deactivatedUsers = users.filter(u => u.user_type !== 'super_admin' && u.is_active === 0 && u.deleted_at === null);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1>Index of /admin/users</h1>
        <p>Parent Directory: <a href="/dashboard" style={styles.link}>../dashboard</a></p>
      </div>

      <div style={styles.divider}></div>

      {error && <div style={{color: 'red', marginBottom: 10}}>*** ERROR: {error} ***</div>}
      
      {loading && <div style={{color: '#0000EE', marginBottom: 10}}>LOADING USER DATABASE...</div>}
      
      {/* SYSTEM ACCOUNTS SECTION */}
      {adminUsers && adminUsers.length > 0 && (
        <>
          <div style={styles.sectionHeader}>SYSTEM_ACCOUNTS</div>
          <div className="table-responsive">
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>UID</th>
                  <th style={styles.th}>EMAIL_ADDRESS</th>
                  <th style={styles.th}>DISPLAY_NAME</th>
                  <th style={styles.th}>DEVICE_ID</th>
                  <th style={styles.th}>SERIAL_NUMBER</th>
                  <th style={styles.th}>ROLE</th>
                  <th style={styles.th}>VERIFIED</th>
                  <th style={styles.th}>COMMANDS</th>
                </tr>
              </thead>
              <tbody>
                {adminUsers.map((user) => (
                  <tr key={user.user_id}>
                    <td style={styles.td}>{user.user_id}</td>
                    <td style={styles.td}><a href={`mailto:${user.email}`} style={styles.link}>{user.email}</a></td>
                    <td style={styles.td}>{user.display_name || 'N/A'}</td>
                    <td style={styles.td}>{user.device_id || 'NONE'}</td>
                    <td style={styles.td}>{user.serial_number || 'NONE'}</td>
                    <td style={styles.td}>
                      <span style={{fontWeight: 'bold', color: 'purple'}}>ROOT</span>
                    </td>
                    <td style={styles.td}>
                      {user.is_verified ? (
                        <span style={{color: 'green'}}>TRUE</span>
                      ) : (
                        <span style={{color: 'red'}}>FALSE</span>
                      )}
                    </td>
                    <td style={styles.td}>-</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={styles.divider}></div>
        </>
      )}

      {/* ACTIVE USERS SECTION */}
      <div style={styles.sectionHeader}>ACTIVE_USER_ACCOUNTS</div>
      <div className="table-responsive">
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>UID</th>
              <th style={styles.th}>EMAIL_ADDRESS</th>
              <th style={styles.th}>DISPLAY_NAME</th>
              <th style={styles.th}>DEVICE_ID</th>
              <th style={styles.th}>SERIAL_NUMBER</th>
              <th style={styles.th}>ROLE</th>
              <th style={styles.th}>VERIFIED</th>
              <th style={styles.th}>COMMANDS</th>
            </tr>
          </thead>
          <tbody>
            {activeUsers && activeUsers.length > 0 ? (
              activeUsers.map((user) => (
                <tr key={user.user_id}>
                  <td style={styles.td}>{user.user_id}</td>
                  <td style={styles.td}><a href={`mailto:${user.email}`} style={styles.link}>{user.email}</a></td>
                  <td style={styles.td}>{user.display_name || 'N/A'}</td>
                  <td style={styles.td}>{user.device_id || 'NONE'}</td>
                  <td style={styles.td}>{user.serial_number || 'NONE'}</td>
                  <td style={styles.td}>USER</td>
                  <td style={styles.td}>
                    {user.is_verified ? (
                      <span style={{color: 'green'}}>TRUE</span>
                    ) : (
                      <span style={{color: 'red'}}>FALSE</span>
                    )}
                  </td>
                  <td style={styles.td}>
                    <div style={{display: 'flex', gap: '10px', flexWrap: 'wrap'}}>
                      {!user.is_verified && (
                        <button onClick={() => handleVerify(user.user_id)} style={styles.cmdBtn}>[VERIFY]</button>
                      )}
                      <button onClick={() => handleDeactivate(user.user_id)} style={styles.cmdBtnDestructive}>[DEACTIVATE]</button>
                      <button onClick={() => handleDelete(user.user_id)} style={styles.cmdBtnDestructive}>[DELETE]</button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={8} style={styles.td}>No active users.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div style={styles.divider}></div>

      {/* DEACTIVATED USERS SECTION */}
      {deactivatedUsers && deactivatedUsers.length > 0 && (
        <>
          <div style={styles.sectionHeader}>DEACTIVATED_USER_ACCOUNTS</div>
          <div className="table-responsive">
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>UID</th>
                  <th style={styles.th}>EMAIL_ADDRESS</th>
                  <th style={styles.th}>DISPLAY_NAME</th>
                  <th style={styles.th}>DEVICE_ID</th>
                  <th style={styles.th}>SERIAL_NUMBER</th>
                  <th style={styles.th}>STATUS</th>
                  <th style={styles.th}>COMMANDS</th>
                </tr>
              </thead>
              <tbody>
                {deactivatedUsers.map((user) => (
                  <tr key={user.user_id}>
                    <td style={styles.td}>{user.user_id}</td>
                    <td style={styles.td}><a href={`mailto:${user.email}`} style={styles.link}>{user.email}</a></td>
                    <td style={styles.td}>{user.display_name || 'N/A'}</td>
                    <td style={styles.td}>{user.device_id || 'NONE'}</td>
                    <td style={styles.td}>{user.serial_number || 'NONE'}</td>
                    <td style={styles.td}><span style={{color: '#aa0000'}}>DEACTIVATED</span></td>
                    <td style={styles.td}>
                      <button onClick={() => handleActivate(user.user_id)} style={styles.cmdBtn}>[ACTIVATE]</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={styles.divider}></div>
        </>
      )}

      <div style={styles.footer}>User database loaded. End of stream.</div>

      {/* CONFIRMATION MODAL */}
      {confirmModal.visible && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <div style={styles.modalTitle}>{confirmModal.title}</div>
            <div style={styles.modalMessage}>{confirmModal.message}</div>
            <div style={styles.modalButtons}>
              <button
                onClick={() => setConfirmModal({ visible: false, action: '', userId: '', title: '', message: '' })}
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
    overflowX: 'auto',
  },
  header: { marginBottom: '20px' },
  sectionHeader: {
    fontWeight: 'bold',
    marginTop: '20px',
    marginBottom: '10px',
    textDecoration: 'underline',
    fontSize: '14px',
  },
  link: { color: '#0000EE', textDecoration: 'underline', cursor: 'pointer' },
  divider: { borderBottom: '1px solid #000', marginBottom: '20px', marginTop: '20px' },
  table: { width: '100%', borderCollapse: 'collapse', minWidth: '1000px' },
  th: { textAlign: 'left', padding: '6px 10px 6px 0', borderBottom: '1px solid #000', fontWeight: 'bold', fontSize: '12px' },
  td: { padding: '6px 10px 6px 0', verticalAlign: 'middle', fontSize: '12px' },
  cmdBtn: {
    background: 'none', border: 'none',
    color: '#0000EE', fontFamily: 'inherit',
    cursor: 'pointer', padding: 0, fontSize: '11px', fontWeight: 'bold'
  },
  cmdBtnDestructive: {
    background: 'none', border: 'none',
    color: '#aa0000', fontFamily: 'inherit',
    cursor: 'pointer', padding: 0, fontSize: '11px', fontWeight: 'bold'
  },
  footer: { marginTop: '30px', borderTop: '1px solid #999', paddingTop: '10px', fontStyle: 'italic', color: '#666'},
  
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

export default UserManagementPage;