import { AuthProvider } from "./context/AuthContext";
import { useHash } from "./hooks/useHash";
import LandingPage from "./components/LandingPage";
import Login from "./components/Login";
import SignUp from "./components/SignUp";
import Onboarding from "./components/Onboarding";
import Dashboard from "./components/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";

function Router() {
  const { hash } = useHash();

  switch (hash) {
    case "login":
      return <Login />;
    case "signup":
      return <SignUp />;
    case "onboarding":
      return (
        <ProtectedRoute>
          <Onboarding />
        </ProtectedRoute>
      );
    case "dashboard":
      return (
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      );
    default:
      return <LandingPage />;
  }
}

function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}

export default App;
