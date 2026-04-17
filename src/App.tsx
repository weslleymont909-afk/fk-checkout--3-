import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import CheckoutPage from './components/CheckoutPage';
import AdminPanel from './components/AdminPanel';
import LandingPage from './components/LandingPage';
import ErrorBoundary from './components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          {/* Admin Routes */}
          <Route path="/admin" element={<AdminPanel />} />
          
          {/* Checkout Routes */}
          <Route path="/checkout/:id" element={<CheckoutPage />} />
          <Route path="/" element={<LandingPage />} />
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
