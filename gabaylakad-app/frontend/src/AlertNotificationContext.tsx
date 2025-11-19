import React, { createContext, useState, useContext, ReactNode } from 'react';

interface Alert {
  id: string;
  message: string;
  createdAt: string;
}

interface AlertNotificationContextType {
  alerts: Alert[];
  setAlerts: React.Dispatch<React.SetStateAction<Alert[]>>;
}

const AlertNotificationContext = createContext<AlertNotificationContextType | undefined>(undefined);

export const AlertNotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  return (
    <AlertNotificationContext.Provider value={{ alerts, setAlerts }}>
      {children}
    </AlertNotificationContext.Provider>
  );
};

export const useAlertNotification = () => {
  const context = useContext(AlertNotificationContext);
  if (context === undefined) {
    throw new Error('useAlertNotification must be used within an AlertNotificationProvider');
  }
  return context;
};