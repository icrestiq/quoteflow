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
import CustomerList from "./components/CustomerList";
import CustomerForm from "./components/CustomerForm";
import CustomerView from "./components/CustomerView";
import FollowUpList from "./components/FollowUpList";
import FollowUpSettings from "./components/FollowUpSettings";
import SubscriptionPricing from "./components/SubscriptionPricing";
import ProtectedRoute from "./components/ProtectedRoute";

function Router() {
  const { hash } = useHash();

  // Customer routes
  if (hash === "customers") {
    return <ProtectedRoute><CustomerList /></ProtectedRoute>;
  }
  if (hash === "customers/new") {
    return <ProtectedRoute><CustomerForm /></ProtectedRoute>;
  }
  if (hash.startsWith("customers/")) {
    const parts = hash.split("/");
    if (parts[1] && /^\d+$/.test(parts[1])) {
      if (parts[2] === "edit") {
        return <ProtectedRoute><CustomerForm id={parts[1]} /></ProtectedRoute>;
      }
      return <ProtectedRoute><CustomerView id={parts[1]} /></ProtectedRoute>;
    }
  }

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
    case "followups":
      return <ProtectedRoute><FollowUpList /></ProtectedRoute>;
    case "followups/settings":
      return <ProtectedRoute><FollowUpSettings /></ProtectedRoute>;
    case "subscription":
      return <ProtectedRoute><SubscriptionPricing /></ProtectedRoute>;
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
