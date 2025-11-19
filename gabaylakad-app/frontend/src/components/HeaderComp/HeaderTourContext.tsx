import React, { createContext, useContext, useRef } from 'react';

interface HeaderTourContextType {
  startTour: () => void;
  registerTourCallback: (cb: () => void) => void;
}

const HeaderTourContext = createContext<HeaderTourContextType>({
  startTour: () => {},
  registerTourCallback: () => {},
});

export const useHeaderTour = () => useContext(HeaderTourContext);

export const HeaderTourProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const tourCallbackRef = useRef<(() => void) | null>(null);

  const startTour = () => {
    if (tourCallbackRef.current) tourCallbackRef.current();
  };
  const registerTourCallback = (cb: () => void) => {
    tourCallbackRef.current = cb;
  };

  return (
    <HeaderTourContext.Provider value={{ startTour, registerTourCallback }}>
      {children}
    </HeaderTourContext.Provider>
  );
};
