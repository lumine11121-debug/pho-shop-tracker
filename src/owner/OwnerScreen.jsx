// src/owner/OwnerScreen.jsx
import { useState } from "react";
import ShopRecord from "./ShopRecord";
import ShopManagement from "./ShopManagement";

export default function OwnerScreen() {
  const [mode, setMode] = useState("record");

  return (
    <div className="owner-container">
      <div className="mode-switch">
        <button className={`mode-btn ${mode === "record" ? "active" : ""}`} onClick={() => setMode("record")}>Shop Record</button>
        <button className={`mode-btn ${mode === "management" ? "active" : ""}`} onClick={() => setMode("management")}>Shop Management</button>
      </div>
      {mode === "record" ? <ShopRecord /> : <ShopManagement />}
    </div>
  );
}