import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { AuthProvider } from './AuthContext.jsx';
import { FeedbackProvider } from './FeedbackContext.jsx';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import BookParcelPage from './pages/BookParcelPage.jsx';
import MyParcelsPage from './pages/MyParcelsPage.jsx';
import './style.css';

const AgentPanel = lazy(() => import('./pages/AgentPanel.jsx'));
createRoot(document.getElementById('root')).render(<React.StrictMode><AuthProvider><FeedbackProvider><BrowserRouter><NavBar/><Routes>
  <Route path="/" element={<LoginPage/>}/>
  <Route path="/book" element={<ProtectedRoute role="customer"><BookParcelPage/></ProtectedRoute>}/>
  <Route path="/my-parcels" element={<ProtectedRoute role="customer"><MyParcelsPage/></ProtectedRoute>}/>
  <Route path="/agent" element={<ProtectedRoute role={['agent', 'admin']}><Suspense fallback={<div className="empty">Loading management tools…</div>}><AgentPanel/></Suspense></ProtectedRoute>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
</Routes></BrowserRouter></FeedbackProvider></AuthProvider></React.StrictMode>);
