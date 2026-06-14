// src/hooks/useWriteQueue.js
import { useState, useEffect, useCallback } from "react";
import { getQueue, flushQueue } from "../db/queueService";

export function useWriteQueue() {
  const [queueLength, setQueueLength] = useState(0);
  const [isFlushing, setIsFlushing] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  const updateQueueLength = useCallback(async () => {
    const queue = await getQueue();
    setQueueLength(queue.length);
  }, []);

  const flush = useCallback(async () => {
    if (isFlushing) return;
    setIsFlushing(true);
    try {
      await flushQueue();
      await updateQueueLength();
    } catch (err) {
      console.error("Flush failed:", err);
    } finally {
      setIsFlushing(false);
    }
  }, [isFlushing, updateQueueLength]);

  const refreshQueueLength = useCallback(async () => {
    await updateQueueLength();
  }, [updateQueueLength]);

  useEffect(() => {
    updateQueueLength();
    if (navigator.onLine) {
      flush();
    }
  }, [updateQueueLength, flush]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      flush();
    };
    const handleOffline = () => {
      setIsOffline(true);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [flush]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (navigator.onLine && queueLength > 0 && !isFlushing) {
        flush();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [queueLength, isFlushing, flush]);

  return { queueLength, isFlushing, isOffline, flush, refreshQueueLength };
}