import { AuthProvider } from "./context/AuthContext";
import { useHash } from "./hooks/useHash";
import LandingPage from "./components/LandingPage";
import Login from "./components/Login";
import SignUp from "./components/SignUp";
import Onboarding from "./components/Onboarding";
import Dashboard from "./components/Dashboard";
import QuoteList from "./components/QuoteList";
import QuoteBuilder from "./components/QuoteBuilder";
import QuoteView from "./components/QuoteView";
import ProtectedRoute from "./components/ProtectedRoute";

function Router() {
  const { hash } = useHash();

  // Quote routes
  if (hash === "quotes") {
    return <ProtectedRoute><QuoteList /></ProtectedRoute>;
  }
  if (hash === "quotes/new") {
    return <ProtectedRoute><QuoteBuilder /></ProtectedRoute>;
  }
  if (hash.startsWith("quotes/")) {
    const id = hash.split("/")[1];
    if (id && /^\d+$/.test(id)) {
      return <ProtectedRoute><QuoteView id={id} /></ProtectedRoute>;
    }
  }

  switch (hash) {
    case "login":
      return <Login />;
    case "signup":
      return <SignUp />;
    case "onboarding":
      return <ProtectedRoute><Onboarding /></ProtectedRoute>;
    case "dashboard":
      return <ProtectedRoute><Dashboard /></ProtectedRoute>;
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
