import React, { Suspense, lazy, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './AuthContext.jsx';
import { FeedbackProvider } from './FeedbackContext.jsx';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import BookParcelPage from './pages/BookParcelPage.jsx';
import MyParcelsPage from './pages/MyParcelsPage.jsx';
import './style.css';

const AgentPanel = lazy(() => import('./pages/AgentPanel.jsx'));
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}
const agentFallback = <div className="page-loader" role="status"><span className="spinner spinner-lg"/><span>Loading management tools…</span></div>;
createRoot(document.getElementById('root')).render(<React.StrictMode><AuthProvider><FeedbackProvider><BrowserRouter><ScrollToTop/><NavBar/><Routes>
  <Route path="/" element={<LoginPage/>}/>
  <Route path="/book" element={<ProtectedRoute role="customer"><BookParcelPage/></ProtectedRoute>}/>
  <Route path="/my-parcels" element={<ProtectedRoute role="customer"><MyParcelsPage/></ProtectedRoute>}/>
  <Route path="/agent" element={<ProtectedRoute role={['agent', 'admin']}><Suspense fallback={agentFallback}><AgentPanel/></Suspense></ProtectedRoute>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
</Routes></BrowserRouter></FeedbackProvider></AuthProvider></React.StrictMode>);
