// src/hooks/useSync.js
import { useState, useEffect } from "react";
import { getFirstSyncComplete, firstInstallSync, incrementalSync, setFirstSyncComplete } from "../db/syncService";

export function useSync() {
  const [syncing, setSyncing] = useState(true);
  const [syncProgress, setSyncProgress] = useState(null);
  const [firstSyncDone, setFirstSyncDone] = useState(false);
  const [syncError, setSyncError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function runSync() {
      try {
        const complete = await getFirstSyncComplete();
        if (!isMounted) return;
        if (!complete) {
          setSyncing(true);
          setSyncProgress({ current: 0, total: null });
          await firstInstallSync((done, total) => {
            if (isMounted) setSyncProgress({ current: done, total });
          });
          await setFirstSyncComplete();
          if (isMounted) setFirstSyncDone(true);
        } else {
          setSyncing(true);
          await incrementalSync();
          if (isMounted) setFirstSyncDone(true);
        }
      } catch (err) {
        console.error("Sync failed:", err);
        if (isMounted) {
          setSyncError(err.message);
          // Still mark as done to allow UI to show, but with error banner
          setFirstSyncDone(true);
        }
      } finally {
        if (isMounted) {
          setSyncing(false);
          setSyncProgress(null);
        }
      }
    }
    runSync();
    return () => { isMounted = false; };
  }, []);

  return { syncing, syncProgress, firstSyncDone, syncError };
}