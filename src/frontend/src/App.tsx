import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./contexts/AuthContext";
import { AppLayout } from "./layouts/AppLayout";
import { Alarms } from "./pages/Alarms";
import { Dashboard } from "./pages/Dashboard";
import { Devices } from "./pages/Devices";
import { Login } from "./pages/Login";
import { Measurements } from "./pages/Measurements";
import { Predictions } from "./pages/Predictions";
import { Signup } from "./pages/Signup";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/measurements" element={<Measurements />} />
              <Route path="/alarms" element={<Alarms />} />
              <Route path="/devices" element={<Devices />} />
              <Route path="/predictions" element={<Predictions />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
