// src/owner/ShopRecord.jsx
import { useState, useRef } from "react";
import { useSync } from "../hooks/useSync";
import MiddleTab from "./MiddleTab";
import LeftTab from "./LeftTab";
import RawDataTab from "./RawDataTab";
import YearSummary from "./YearSummary";
import AllTimeSummary from "./AllTimeSummary";
import { deleteCollection } from "../firebase/deleteService";
import { openDB } from "../db/indexedDB";

export default function ShopRecord() {
  const { syncing, syncProgress, firstSyncDone, syncError } = useSync();
  const [activeTab, setActiveTab] = useState("middle");
  const [globalPeriod, setGlobalPeriod] = useState("day");
  const [showYear, setShowYear] = useState(false);
  const [showAllTime, setShowAllTime] = useState(false);
  const [resetModal, setResetModal] = useState(false);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetOptions, setResetOptions] = useState({
    orders: false,
    menu: false,
    categories: false
  });
  const clickCountRef = useRef(0);
  const clickTimeoutRef = useRef(null);

  const handleLastSyncClick = () => {
    clickCountRef.current += 1;
    if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
    clickTimeoutRef.current = setTimeout(() => {
      clickCountRef.current = 0;
    }, 1000);
    if (clickCountRef.current >= 5) {
      clickCountRef.current = 0;
      setResetModal(true);
    }
  };

  const handleReset = async () => {
    if (resetPassword !== "reset123") {
      setResetError("Invalid password");
      return;
    }
    setResetError("");
    try {
      if (resetOptions.orders) {
        await deleteCollection("orders");
        const db = await openDB();
        const tx = db.transaction("orders", "readwrite");
        const store = tx.objectStore("orders");
        await store.clear();
        await tx.done;
      }
      if (resetOptions.menu) {
        await deleteCollection("menu");
        const db = await openDB();
        const tx = db.transaction("menuCache", "readwrite");
        const store = tx.objectStore("menuCache");
        await store.clear();
        await tx.done;
      }
      if (resetOptions.categories) {
        await deleteCollection("categories");
      }
      window.location.reload();
    } catch (err) {
      setResetError(err.message);
    }
  };

  if (!firstSyncDone && syncing && syncProgress !== null) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <div>Setting up your records...</div>
        {syncProgress.total && <div>{syncProgress.current} of {syncProgress.total} orders synced</div>}
      </div>
    );
  }

  if (showYear) return <YearSummary onBack={() => setShowYear(false)} />;
  if (showAllTime) return <AllTimeSummary onBack={() => setShowAllTime(false)} />;

  return (
    <>
      <div
        className="last-synced"
        onClick={handleLastSyncClick}
        style={{ cursor: "pointer", userSelect: "none" }}
      >
        Last synced: {new Date().toLocaleString()}
      </div>
      {syncError && <div className="offline-banner" style={{ background: "rgba(232,90,90,0.2)", borderColor: "var(--red)", color: "var(--red)", marginBottom: 12 }}>⚠️ Sync error: {syncError}. Using local data.</div>}
      <div className="period-filter">
        {["day", "week", "month"].map(p => (
          <button key={p} className={`period-chip ${globalPeriod === p ? "active" : ""}`} onClick={() => setGlobalPeriod(p)}>{p.toUpperCase()}</button>
        ))}
        <button className="period-chip" onClick={() => setShowYear(true)}>YEAR</button>
        <button className="period-chip" onClick={() => setShowAllTime(true)}>ALL TIME</button>
      </div>
      <div className="tabs">
        <button className={`tab ${activeTab === "middle" ? "active" : ""}`} onClick={() => setActiveTab("middle")}>Daily Essentials</button>
        <button className={`tab ${activeTab === "left" ? "active" : ""}`} onClick={() => setActiveTab("left")}>Graphs</button>
        <button className={`tab ${activeTab === "right" ? "active" : ""}`} onClick={() => setActiveTab("right")}>Raw Data</button>
      </div>
      {activeTab === "middle" && <MiddleTab period={globalPeriod} />}
      {activeTab === "left" && <LeftTab />}
      {activeTab === "right" && <RawDataTab />}

      {/* Reset Modal */}
      {resetModal && (
        <div className="modal-overlay" onClick={() => setResetModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Developer Reset</h3>
            <div className="checkbox-group">
              <label><input type="checkbox" checked={resetOptions.orders} onChange={(e) => setResetOptions({...resetOptions, orders: e.target.checked})} /> Delete Orders</label>
              <label><input type="checkbox" checked={resetOptions.menu} onChange={(e) => setResetOptions({...resetOptions, menu: e.target.checked})} /> Delete Menu</label>
              <label><input type="checkbox" checked={resetOptions.categories} onChange={(e) => setResetOptions({...resetOptions, categories: e.target.checked})} /> Delete Categories</label>
            </div>
            <input
              type="password"
              placeholder="Reset password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
            />
            {resetError && <div className="inline-error">{resetError}</div>}
            <div className="modal-buttons">
              <button className="btn-secondary" onClick={() => setResetModal(false)}>Cancel</button>
              <button className="btn-danger" onClick={handleReset}>Delete Selected</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
