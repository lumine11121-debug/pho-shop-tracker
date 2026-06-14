import { useState, useEffect } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { SHOP_ID } from "../constants";
import { openDB } from "../db/indexedDB";

export function useMenu() {
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let unsubscribe = null;
    let isMounted = true;

    async function loadFromCache() {
      try {
        const idb = await openDB();
        const tx = idb.transaction("menuCache", "readonly");
        const store = tx.objectStore("menuCache");
        const cached = await store.getAll();
        if (cached.length > 0 && isMounted) {
          setMenuItems(cached);
          const cats = [...new Set(cached.map(item => item.category).filter(Boolean))];
          setCategories(cats);
          setLoading(false);
        }
      } catch (err) {
        console.error("Failed to load menu from cache:", err);
      }
    }

    async function fetchFromFirebase() {
      try {
        const q = query(collection(db, "menu"), where("shopId", "==", SHOP_ID));
        unsubscribe = onSnapshot(q, async (snapshot) => {
          const items = snapshot.docs.map(doc => ({ itemId: doc.id, ...doc.data() }));
          if (!isMounted) return;
          setMenuItems(items);
          const cats = [...new Set(items.map(item => item.category).filter(Boolean))];
          setCategories(cats);
          setLoading(false);
          setError(null);

          const idb = await openDB();
          const tx = idb.transaction("menuCache", "readwrite");
          const store = tx.objectStore("menuCache");
          await store.clear();
          for (const item of items) {
            await store.put(item);
          }
          await new Promise(resolve => { tx.oncomplete = resolve; });
        }, (err) => {
          if (isMounted) {
            setError(err.message);
            setLoading(false);
          }
        });
      } catch (err) {
        if (isMounted) {
          setError(err.message);
          setLoading(false);
        }
      }
    }

    loadFromCache();
    fetchFromFirebase();

    return () => {
      isMounted = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  return { menuItems, categories, loading, error };
}