import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import OAuthSuccess from "./pages/OauthSuccess";
import Signup from "./pages/Signup";

const Home = lazy(() => import("./pages/Home"));
const AppShell = lazy(() => import("./AppShell"));

export default function App() {
  const { isAuthenticated } = useAuth();
  const guestOnly = (page) => (isAuthenticated ? <Navigate to="/app" replace /> : page);

  return (
    <>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={guestOnly(<Home />)} />
          <Route path="/login" element={guestOnly(<Login />)} />
          <Route path="/signup" element={guestOnly(<Signup />)} />
          <Route path="/oauth-success" element={<OAuthSuccess />} />
          <Route
            path="/app"
            element={isAuthenticated ? <AppShell /> : <Navigate to="/login" replace />}
          />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </Suspense>
      <ToastContainer position="top-right" autoClose={3000} theme="light" />
    </>
  );
}
