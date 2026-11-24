import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import FuelPass from './pages/FuelPass';
import BillEntry from './pages/BillEntry';
import History from './pages/History';
import UpdateOldBills from './pages/UpdateOldBills';
import Family from './pages/Family';
import { Layout } from './components/Layout';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Wrap authenticated routes in Layout and ProtectedRoute */}
          <Route path="/" element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }>
            <Route index element={<Dashboard />} />
            <Route path="pass" element={<FuelPass />} />
            <Route path="bill" element={<BillEntry />} />
            <Route path="history" element={<History />} />
            <Route path="update-old-bills" element={<UpdateOldBills />} />
            <Route path="family" element={<Family />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
