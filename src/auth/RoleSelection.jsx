// src/auth/RoleSelection.jsx
import { useState } from "react";
import { useRole } from "../RoleContext";
import { CASHIER_PASSWORD, OWNER_PASSWORD } from "../constants";

export default function RoleSelection() {
  const { setCurrentRole, setIsAuthenticated } = useRole();
  const [selectedRole, setSelectedRole] = useState(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [passwordTouched, setPasswordTouched] = useState(false);

  const handleLogin = () => {
    if (selectedRole === "cashier" && password === CASHIER_PASSWORD) {
      setCurrentRole("cashier");
      setIsAuthenticated(true);
    } else if (selectedRole === "owner" && password === OWNER_PASSWORD) {
      setCurrentRole("owner");
      setIsAuthenticated(true);
    } else {
      setError("Invalid password");
    }
  };

  const isPasswordValid = password.length > 0;
  const showPasswordWarning = passwordTouched && !isPasswordValid;

  return (
    <div className="role-container">
      <div className="role-card">
        <h2>Pho Shop Tracker</h2>
        <div className="role-buttons">
          <button
            className={`role-btn ${selectedRole === "cashier" ? "active" : "inactive"}`}
            onClick={() => { setSelectedRole("cashier"); setError(""); setPasswordTouched(false); setPassword(""); }}
          >
            Cashier
          </button>
          <button
            className={`role-btn ${selectedRole === "owner" ? "active" : "inactive"}`}
            onClick={() => { setSelectedRole("owner"); setError(""); setPasswordTouched(false); setPassword(""); }}
          >
            Owner
          </button>
        </div>
        {selectedRole && (
          <div className="password-input">
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setPasswordTouched(true)}
              onKeyPress={(e) => e.key === "Enter" && handleLogin()}
              style={{ borderColor: showPasswordWarning ? "var(--red)" : "" }}
            />
            {showPasswordWarning && <div className="inline-error">Password is required</div>}
            <button className="btn-primary" style={{ marginTop: 12 }} onClick={handleLogin}>Login</button>
          </div>
        )}
        {error && <div className="error-message">{error}</div>}
      </div>
    </div>
  );
}
