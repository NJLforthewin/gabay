import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../services/api';
import ConfirmationModal from '../components/ConfirmationModal';

const ArchivedUsersPage: React.FC = () => {
  const { token } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [userToRestore, setUserToRestore] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await userApi.listUsers(token!);
      
      if (response.data && response.data.users) {
        setUsers(response.data.users);
      } else {
        setUsers([]);
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to fetch users';
      setError(errorMsg);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (userId: string) => {
    setUserToRestore(userId);
    setShowRestoreModal(true);
  };

  const handleConfirmRestore = async () => {
    if (!userToRestore) return;
    
    try {
      await userApi.restoreUser(token!, userToRestore);
      setError('User restored successfully');
      setShowRestoreModal(false);
      setUserToRestore(null);
      fetchUsers();
    } catch (err: any) {
      setError('Error restoring user');
      setShowRestoreModal(false);
      setUserToRestore(null);
    }
  };

  const handlePermanentDelete = (userId: string) => {
    setUserToDelete(userId);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    
    try {
      await userApi.permanentlyDeleteUser(token!, userToDelete);
      setError('User permanently deleted');
      setShowDeleteModal(false);
      setUserToDelete(null);
      fetchUsers();
    } catch (err: any) {
      setError('Error permanently deleting user');
      setShowDeleteModal(false);
      setUserToDelete(null);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  // Only show archived users
  const archivedUsers = users.filter(u => u.user_type !== 'super_admin' && u.deleted_at !== null);

  const calculateDaysRemaining = (restoreBy: string) => {
    const deadline = new Date(restoreBy);
    const now = new Date();
    const daysLeft = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, daysLeft);
  };

  return (
    <div style={styles.container}>
      <ConfirmationModal
        isOpen={showDeleteModal}
        title="⚠️ PERMANENT USER DELETION"
        description="This action is IRREVERSIBLE. The user account and all associated data will be permanently deleted from the DATABASE. Type the confirmation text below to proceed."
        requiredInput="I understand this is irreversible. Delete permanently."
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setShowDeleteModal(false);
          setUserToDelete(null);
        }}
        isDangerous={true}
      />

      <ConfirmationModal
        isOpen={showRestoreModal}
        title="🔄 RESTORE USER ACCOUNT"
        description="This will restore the user account from the archive. The user will regain access to their account and all associated data. Type the confirmation text below to proceed."
        requiredInput="I understand. Restore this account."
        onConfirm={handleConfirmRestore}
        onCancel={() => {
          setShowRestoreModal(false);
          setUserToRestore(null);
        }}
        isDangerous={false}
      />

      <div style={styles.header}>
        <h1>Index of /admin/archived-users</h1>
        <p>Parent Directory: <a href="/dashboard" style={styles.link}>../dashboard</a></p>
      </div>

      <div style={styles.divider}></div>

      {error && <div style={{color: 'red', marginBottom: 10}}>*** ERROR: {error} ***</div>}
      
      {loading && <div style={{color: '#0000EE', marginBottom: 10}}>LOADING ARCHIVED USER DATABASE...</div>}
      
      {/* ARCHIVED USERS SECTION */}
      {archivedUsers && archivedUsers.length > 0 ? (
        <>
          <div style={styles.sectionHeader}>ARCHIVED_USER_ACCOUNTS (SCHEDULED FOR DELETION)</div>
          <div className="table-responsive">
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>UID</th>
                  <th style={styles.th}>EMAIL_ADDRESS</th>
                  <th style={styles.th}>DISPLAY_NAME</th>
                  <th style={styles.th}>DELETED_AT</th>
                  <th style={styles.th}>DAYS_REMAINING</th>
                  <th style={styles.th}>COMMANDS</th>
                </tr>
              </thead>
              <tbody>
                {archivedUsers.map((user) => {
                  const daysRemaining = calculateDaysRemaining(user.restore_by);
                  const isExpiringsoon = daysRemaining <= 5;
                  
                  return (
                    <tr key={user.user_id} style={styles.row}>
                      <td style={styles.td}>{user.user_id}</td>
                      <td style={styles.td}>{user.email}</td>
                      <td style={styles.td}>{user.first_name} {user.last_name}</td>
                      <td style={styles.td}>
                        {user.deleted_at ? new Date(user.deleted_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td style={{...styles.td, color: isExpiringsoon ? '#CC0000' : '#000'}}>
                        {daysRemaining} days
                      </td>
                      <td style={styles.td}>
                        <button 
                          onClick={() => handleRestore(user.user_id.toString())}
                          style={{...styles.btn, marginRight: '8px'}}
                        >
                          [RESTORE]
                        </button>
                        <button 
                          onClick={() => handlePermanentDelete(user.user_id.toString())}
                          style={{...styles.btn, backgroundColor: '#CC0000', color: '#fff'}}
                        >
                          [DELETE_PERMANENT]
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div style={styles.emptyState}>
          <p>No archived users found. All users are active!</p>
        </div>
      )}

      <div style={{marginTop: '30px', fontSize: '12px', color: '#666'}}>
        User database loaded. End of stream.
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    padding: '20px',
    fontFamily: '"Consolas", "Courier New", monospace',
    backgroundColor: '#fff',
    color: '#000',
  },
  header: {
    marginBottom: '20px',
  },
  link: {
    color: '#0000EE',
    textDecoration: 'underline',
  },
  divider: {
    borderTop: '1px solid #000',
    marginBottom: '20px',
  },
  sectionHeader: {
    backgroundColor: '#f0f0f0',
    padding: '8px',
    fontWeight: 'bold',
    marginBottom: '10px',
    borderLeft: '3px solid #000',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginBottom: '20px',
  },
  th: {
    backgroundColor: '#f0f0f0',
    padding: '8px',
    textAlign: 'left',
    fontWeight: 'bold',
    borderBottom: '1px solid #000',
    fontSize: '12px',
  },
  td: {
    padding: '8px',
    borderBottom: '1px dashed #ccc',
    fontSize: '12px',
  },
  row: {
    backgroundColor: '#fafafa',
  },
  btn: {
    backgroundColor: '#0066cc',
    color: '#fff',
    border: '1px solid #000',
    padding: '4px 8px',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '11px',
    fontWeight: 'bold',
  },
  emptyState: {
    padding: '20px',
    textAlign: 'center',
    color: '#666',
    backgroundColor: '#f9f9f9',
    border: '1px dashed #ccc',
  },
};

export default ArchivedUsersPage;
