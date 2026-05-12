import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './styles/index.css';
import { MainLayout } from './components/main-layout.tsx';
import LandingPage from './components/LandingPage.tsx';
import Login from './components/Login.tsx';
import Subscription from './components/Subscription.tsx';
import Register from './components/Register.tsx';
import ForgotPassword from './components/ForgotPassword.tsx';
import GoogleCallback from './components/GoogleCallback.tsx';
import SubscriptionSuccess from './components/SubscriptionSuccess.tsx';
import Support from './components/Support.tsx';
import PolicyPage from './components/PolicyPage.tsx';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<MainLayout />} />
        <Route path="/login" element={<Login />} />
        <Route path="/subscription" element={<Subscription />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/auth/google/callback" element={<GoogleCallback />} />
        <Route path="/subscription/success" element={<SubscriptionSuccess />} />
        <Route path="/support" element={<Support />} />
        <Route path="/policy" element={<PolicyPage />} />
      </Routes>
    </Router>
  );
}

