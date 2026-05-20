import { Route, Routes, Navigate } from 'react-router-dom';
import AdminDashboard from './features/admin/AdminDashboard';
import RideTracker from './features/tracker/RideTracker';

function App() {
  return (
    <Routes>
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/ride-tracker" element={<RideTracker rideId="" />} />
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  );
}

export default App;
