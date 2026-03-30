import React, { useState, useEffect, useRef } from 'react';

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
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Handle Escape key and Body Scroll lock
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onCancel();
      };
      window.addEventListener('keydown', handleEsc);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleEsc);
      };
    }
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const isMatched = inputValue === requiredInput;

  const handleConfirm = () => {
    if (isMatched) {
      onConfirm(inputValue);
      setInputValue('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && isMatched) {
      handleConfirm();
    }
  };

  // Dynamic Styles based on state
  const themeColor = isDangerous ? '#D32F2F' : '#0066cc';
  const borderColor = isDangerous ? '#D32F2F' : '#222';

  return (
    <div style={styles.overlay}>
      <div style={{
        ...styles.modal,
        border: `2px solid ${borderColor}`,
        boxShadow: `8px 8px 0px ${isDangerous ? 'rgba(211, 47, 47, 0.2)' : 'rgba(0, 0, 0, 0.2)'}`
      }}>
        
        {/* Header */}
        <div style={{
          ...styles.modalHeader,
          backgroundColor: isDangerous ? '#D32F2F' : '#eeeeee',
          borderBottom: `2px solid ${borderColor}`
        }}>
          <h2 style={{...styles.modalTitle, color: isDangerous ? '#fff' : '#000'}}>
            {isDangerous ? '[!] CRITICAL_ACTION' : '[i] SYSTEM_PROMPT'}: {title.toUpperCase()}
          </h2>
          <button
            onClick={() => { setInputValue(''); onCancel(); }}
            style={{...styles.closeButton, color: isDangerous ? '#fff' : '#000'}}
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div style={styles.modalBody}>
          <p style={styles.description}>{description}</p>
          
          <div style={styles.inputSection}>
            <label style={styles.label}>
              {"> "}PLEASE TYPE: <span style={styles.highlightText}>{requiredInput}</span>
            </label>
            
            <div style={styles.inputWrapper}>
              <span style={{...styles.promptArrow, color: isMatched ? '#00AA00' : '#666'}}>{">"}</span>
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="..."
                style={{
                  ...styles.input,
                  color: isMatched ? '#00AA00' : '#000',
                  outlineColor: isMatched ? '#00AA00' : themeColor
                }}
                autoFocus
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={styles.modalFooter}>
          <button
            onClick={() => { setInputValue(''); onCancel(); }}
            style={styles.cancelBtn}
          >
            [ ESC : CANCEL ]
          </button>
          <button
            onClick={handleConfirm}
            disabled={!isMatched}
            style={{
              ...styles.confirmBtn,
              backgroundColor: isMatched ? themeColor : '#ccc',
              cursor: isMatched ? 'pointer' : 'not-allowed',
              opacity: isMatched ? 1 : 0.5,
              transform: isMatched ? 'none' : 'none'
            }}
          >
            [ ENTER : CONFIRM {isDangerous ? 'DELETION' : 'ACTION'} ]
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
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    backdropFilter: 'blur(2px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    fontFamily: '"Consolas", "Courier New", monospace',
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: '0',
    width: '95%',
    maxWidth: '500px',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 15px',
  },
  modalTitle: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 'bold',
    letterSpacing: '1px',
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '22px',
    cursor: 'pointer',
    padding: '0 5px',
    lineHeight: '1',
  },
  modalBody: {
    padding: '24px',
    backgroundColor: '#fff',
  },
  description: {
    margin: '0 0 24px 0',
    color: '#333',
    lineHeight: '1.6',
    fontSize: '14px',
    borderLeft: '3px solid #ccc',
    paddingLeft: '15px',
  },
  inputSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    backgroundColor: '#f8f8f8',
    padding: '15px',
    border: '1px solid #ddd',
  },
  label: {
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#555',
    letterSpacing: '0.5px',
  },
  highlightText: {
    color: '#000',
    backgroundColor: '#ffff00',
    padding: '2px 4px',
    fontWeight: 'bold',
  },
  inputWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#fff',
    border: '1px solid #000',
    padding: '5px 10px',
  },
  promptArrow: {
    fontWeight: 'bold',
    fontSize: '16px',
  },
  input: {
    flex: 1,
    padding: '8px 0',
    fontSize: '16px',
    fontFamily: '"Consolas", "Courier New", monospace',
    border: 'none',
    backgroundColor: 'transparent',
    outline: 'none',
    textTransform: 'none',
  },
  modalFooter: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    padding: '15px 24px 24px 24px',
    justifyContent: 'flex-end',
    backgroundColor: '#fff',
  },
  cancelBtn: {
    backgroundColor: '#f0f0f0',
    color: '#444',
    border: '1px solid #444',
    padding: '8px 16px',
    cursor: 'pointer',
    fontFamily: '"Consolas", "Courier New", monospace',
    fontSize: '12px',
    fontWeight: 'bold',
    transition: 'all 0.1s', ':hover': { backgroundColor: '#ddd' }
  } as React.CSSProperties,
  confirmBtn: {
    color: '#fff',
    border: '1px solid #000',
    padding: '8px 16px',
    fontFamily: '"Consolas", "Courier New", monospace',
    fontSize: '12px',
    fontWeight: 'bold',
    transition: 'all 0.1s',
  },
};

export default ConfirmationModal;