"use client";

import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Battery } from '@/ai/flows/recommend-best-battery';

export function useBatteries() {
  const [batteries, setBatteries] = useState<Battery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'batteries'), orderBy('id', 'asc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const batteryData: Battery[] = snapshot.docs.map(doc => ({
        ...doc.data() as Battery,
        id: doc.id,
      }));
      setBatteries(batteryData);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching batteries:", err);
      setError(err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { batteries, loading, error };
}