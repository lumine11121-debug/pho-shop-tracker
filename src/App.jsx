// src/App.jsx
import { RoleProvider, useRole } from "./RoleContext";
import RoleSelection from "./auth/RoleSelection";
import CashierScreen from "./cashier/CashierScreen";
import OwnerScreen from "./owner/OwnerScreen";

function AppContent() {
  const { currentRole, isAuthenticated } = useRole();
  if (!isAuthenticated) return <RoleSelection />;
  if (currentRole === "cashier") return <CashierScreen />;
  if (currentRole === "owner") return <OwnerScreen />;
  return <RoleSelection />;
}

function App() {
  return (
    <RoleProvider>
      <AppContent />
    </RoleProvider>
  );
}

export default App;
