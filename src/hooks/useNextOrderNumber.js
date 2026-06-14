// src/hooks/useNextOrderNumber.js
import { useState, useEffect } from "react";
import { getDocs, collection, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { SHOP_ID } from "../constants";
import { getQueue } from "../db/queueService";

export function useNextOrderNumber() {
  const [nextNumber, setNextNumber] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMaxOrderNumber() {
      try {
        // Firebase orders
        const q = query(
          collection(db, "orders"),
          where("shopId", "==", SHOP_ID),
          orderBy("orderNumber", "desc"),
          limit(1)
        );
        const snapshot = await getDocs(q);
        let max = snapshot.empty ? 0 : snapshot.docs[0].data().orderNumber;

        // Check write queue (offline orders)
        const queue = await getQueue();
        if (Array.isArray(queue)) {
          for (const item of queue) {
            if (item.orderData?.orderNumber > max) max = item.orderData.orderNumber;
          }
        }

        setNextNumber(max + 1);
      } catch (err) {
        console.error("Failed to fetch max order number:", err);
        setNextNumber(1);
      } finally {
        setLoading(false);
      }
    }
    fetchMaxOrderNumber();
  }, []);

  return { nextNumber, loading };
}