import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./Contexts/authContext/Authication";

export default function ProtectedRoute({ children }) {
  const { userLoggedIn, loading } = useAuth();
  const location = useLocation();

  if (loading) return null; // AuthProvider already hides children while loading
  if (!userLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}
