import Dashboard from './pages/Dashboard';
import React, { useState } from 'react';
import { BrowserRouter as Router, Route, Routes, useNavigate, useLocation } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import HistoryPage from './pages/History';
import LocationPage from './pages/Location';
import ProfileDesktop from './pages/ProfileDesktop';
import ProfileMobilePage from './pages/ProfileMobilePage';
import Verify from './pages/Verify';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import EditProfile from './pages/EditProfile';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { HeaderTourProvider } from './components/HeaderComp/HeaderTourContext';
import { IdleTimerProvider } from './context/IdleTimerProvider';
import { CssBaseline, Box } from '@mui/material';

class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: any}> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false, error: null };
    }
    static getDerivedStateFromError(error: any) {
        return { hasError: true, error };
    }
    componentDidCatch(error: any, info: any) {
        console.error('ErrorBoundary caught an error:', error, info);
    }
    render() {
        if (this.state.hasError) {
            return <div>Something went wrong: {this.state.error?.message || 'Unknown error'}</div>;
        }
        return this.props.children;
    }
}


const App: React.FC = () => {
    const [sidebarExpanded, setSidebarExpanded] = React.useState(false);

    return (
        <ErrorBoundary>
            <LanguageProvider>
                <ThemeProvider>
                    <Router>
                        <IdleTimerProvider>
                            <HeaderTourProvider>
                                <CssBaseline />
                                <Routes>
                                    <Route path="/" element={<Login />} />
                                    <Route path="/login" element={<Login />} />
                                    <Route path="/register" element={<Register />} />
                                    <Route path="/reset-password" element={<ResetPassword />} />
                                    <Route path="/forgot-password" element={<ForgotPassword />} />
                                    <Route path="/verify" element={<Verify />} />
                                    <Route path="/edit-profile" element={<EditProfile />} />
                                    <Route element={<MainLayout />}>
                                        <Route path="/dashboard" element={<Dashboard sidebarExpanded={sidebarExpanded} setSidebarExpanded={setSidebarExpanded} />} />
                                        <Route path="/history" element={<HistoryPage />} />
                                        <Route path="/location" element={<LocationPage />} />
                                        <Route path="/profile-mobile" element={<ProfileMobilePage />} />
                                        <Route path="/profile" element={<ProfileDesktop />} />
                                    </Route>
                                    <Route path="*" element={<div>404 - Page Not Found</div>} />
                                </Routes>
                            </HeaderTourProvider>
                        </IdleTimerProvider>
                    </Router>
                </ThemeProvider>
            </LanguageProvider>
        </ErrorBoundary>
    );
};

export default App;