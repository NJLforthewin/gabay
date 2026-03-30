import React from 'react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  requiredInput: string;
  onConfirm: (inputValue: string) => void;
  onCancel: () => void;
  isDangerous?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  title,
  description,
  requiredInput,
  onConfirm,
  onCancel,
  isDangerous = false
}) => {
  const [inputValue, setInputValue] = React.useState('');

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (inputValue === requiredInput) {
      onConfirm(inputValue);
      setInputValue('');
    } else {
      alert('Input does not match. Please try again.');
    }
  };

  const handleCancel = () => {
    setInputValue('');
    onCancel();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && inputValue === requiredInput) {
      handleConfirm();
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={{...styles.modal, borderColor: isDangerous ? '#CC0000' : '#000'}}>
        <div style={{...styles.modalHeader, borderBottomColor: isDangerous ? '#CC0000' : '#000'}}>
          <h2 style={styles.modalTitle}>{title}</h2>
          <button
            onClick={handleCancel}
            style={styles.closeButton}
            title="Close"
          >
            ✕
          </button>
        </div>

        <div style={styles.modalBody}>
          <p style={styles.description}>{description}</p>
          
          <div style={styles.inputSection}>
            <label style={styles.label}>Type the following to confirm:</label>
            <div style={styles.requiredTextBox}>
              {requiredInput}
            </div>
            
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter the text above..."
              style={{
                ...styles.input,
                borderColor: inputValue === requiredInput ? '#00AA00' : '#999'
              }}
              autoFocus
            />
          </div>
        </div>

        <div style={styles.modalFooter}>
          <button
            onClick={handleCancel}
            style={styles.cancelBtn}
          >
            [CANCEL]
          </button>
          <button
            onClick={handleConfirm}
            disabled={inputValue !== requiredInput}
            style={{
              ...styles.confirmBtn,
              backgroundColor: inputValue === requiredInput ? (isDangerous ? '#CC0000' : '#0066cc') : '#ccc',
              cursor: inputValue === requiredInput ? 'pointer' : 'not-allowed',
              opacity: inputValue === requiredInput ? 1 : 0.6
            }}
          >
            [CONFIRM {isDangerous ? 'DELETE' : ''}]
          </button>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    fontFamily: '"Consolas", "Courier New", monospace',
  },
  modal: {
    backgroundColor: '#fff',
    border: '2px solid #000',
    borderRadius: '0',
    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.3)',
    width: '90%',
    maxWidth: '550px',
    overflow: 'hidden',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px 20px',
    borderBottom: '2px solid #000',
    backgroundColor: '#f0f0f0',
  },
  modalTitle: {
    margin: 0,
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#000',
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    color: '#000',
    padding: 0,
    width: '24px',
    height: '24px',
  },
  modalBody: {
    padding: '20px',
    minHeight: '120px',
  },
  description: {
    margin: '0 0 20px 0',
    color: '#000',
    lineHeight: '1.5',
    fontSize: '13px',
  },
  inputSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  label: {
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#333',
  },
  requiredTextBox: {
    backgroundColor: '#f5f5f5',
    border: '1px dashed #999',
    padding: '10px',
    fontFamily: '"Consolas", "Courier New", monospace',
    fontSize: '12px',
    color: '#000',
    wordWrap: 'break-word',
  },
  input: {
    padding: '8px',
    fontSize: '12px',
    fontFamily: '"Consolas", "Courier New", monospace',
    border: '1px solid #999',
    backgroundColor: '#fff',
    color: '#000',
  },
  modalFooter: {
    display: 'flex',
    gap: '10px',
    padding: '15px 20px',
    borderTop: '1px solid #ccc',
    backgroundColor: '#f9f9f9',
    justifyContent: 'flex-end',
  },
  cancelBtn: {
    backgroundColor: '#808080',
    color: '#fff',
    border: '1px solid #000',
    padding: '6px 12px',
    cursor: 'pointer',
    fontFamily: '"Consolas", "Courier New", monospace',
    fontSize: '11px',
    fontWeight: 'bold',
  },
  confirmBtn: {
    color: '#fff',
    border: '1px solid #000',
    padding: '6px 12px',
    fontFamily: '"Consolas", "Courier New", monospace',
    fontSize: '11px',
    fontWeight: 'bold',
  },
};

export default ConfirmationModal;
