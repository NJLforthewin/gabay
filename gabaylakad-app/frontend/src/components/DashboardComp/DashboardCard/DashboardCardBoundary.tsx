
import React, { useState } from 'react';
import { Alert, AlertTitle } from '@mui/material';
import { useLanguage } from '../../../context/LanguageContext';

interface DashboardCardBoundaryProps {
  children: React.ReactNode;
}

const DashboardCardBoundary: React.FC<DashboardCardBoundaryProps> = ({ children }) => {
  const { t } = useLanguage();
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Error boundary logic using ErrorBoundary fallback
  // Since hooks can't catch errors, use a wrapper
  interface ErrorCatcherProps {
    onError: (error: Error) => void;
    children: React.ReactNode;
  }
  class ErrorCatcher extends React.Component<ErrorCatcherProps> {
    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
      this.props.onError(error);
      if (process.env.NODE_ENV === 'development') {
        // eslint-disable-next-line no-console
        console.error('DashboardCardBoundary caught error:', error, errorInfo);
      }
    }
    render() {
      return this.props.children;
    }
  }

  if (hasError) {
    return (
      <Alert severity="error" sx={{ width: '100%', alignItems: 'center' }}>
        <AlertTitle>{t('errors.error')}</AlertTitle>
        {t('errors.failedToLoad')}. {t('errors.pleaseTryRefreshing')}.
        {/* Optionally display error details in development */}
        {process.env.NODE_ENV === 'development' && error?.message && (
          <pre style={{ fontSize: '0.7rem', marginTop: '8px', whiteSpace: 'pre-wrap' }}>
            {error.message}
          </pre>
        )}
      </Alert>
    );
  }

  return (
    <ErrorCatcher onError={(err) => { setHasError(true); setError(err); }}>
      {children}
    </ErrorCatcher>
  );
};

export default DashboardCardBoundary;
