// This file is kept for backwards compatibility — the admin dashboard is now at AdminDashboard.tsx
// Re-export applyColorOverrides from componentStyles for any legacy imports
export { applyColorOverrides } from "@/lib/componentStyles";

import { Navigate } from "react-router-dom";

const AdminPage = () => <Navigate to="/admin" replace />;
export default AdminPage;
