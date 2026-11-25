import { lazy } from 'react';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import { Layout } from './components/Layout';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

// Each page is its own chunk, so the first load only downloads what it shows
const named = (load, name) => lazy(() => load().then((module) => ({ default: module[name] })));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const FuelPass = lazy(() => import('./pages/FuelPass'));
const BillEntry = lazy(() => import('./pages/BillEntry'));
const History = lazy(() => import('./pages/History'));
const UpdateOldBills = lazy(() => import('./pages/UpdateOldBills'));
const Vehicles = lazy(() => import('./pages/Vehicles'));
const Documents = lazy(() => import('./pages/Documents'));
const Settings = lazy(() => import('./pages/Settings'));
const VehicleSettings = named(() => import('./components/VehicleSettings'), 'VehicleSettings');
const FamilySettings = named(() => import('./components/FamilySettings'), 'FamilySettings');
const CalendarSettings = named(() => import('./components/CalendarSettings'), 'CalendarSettings');
const GeneralSettings = named(() => import('./components/GeneralSettings'), 'GeneralSettings');

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            <Route index element={<Dashboard />} />
            <Route path="vehicles" element={<Vehicles />} />
            <Route path="documents" element={<Documents />} />
            <Route path="pass" element={<FuelPass />} />
            <Route path="bill" element={<BillEntry />} />
            <Route path="history" element={<History />} />
            <Route path="update-old-bills" element={<UpdateOldBills />} />
            <Route path="settings" element={<Settings />}>
              <Route index element={<Navigate to="/settings/vehicles" replace />} />
              <Route path="vehicles" element={<VehicleSettings />} />
              <Route path="family" element={<FamilySettings />} />
              <Route path="calendar" element={<CalendarSettings />} />
              <Route path="general" element={<GeneralSettings />} />
              <Route path="*" element={<Navigate to="/settings/vehicles" replace />} />
            </Route>
            {/* Old address of the family page */}
            <Route path="family" element={<Navigate to="/settings/family" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
