// hooks/useOffline.ts
import { useState, useEffect } from 'react';
import { onSnapshot, collection, query } from 'firebase/firestore';
import { db, goOffline, goOnline } from '../firebase';

export const useOfflineData = (collectionName: string) => {
  const [data, setData] = useState<any[]>([]);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const q = query(collection(db, collectionName));
    
    const unsubscribe = onSnapshot(
      q, 
      (querySnapshot) => {
        const items: any[] = [];
        querySnapshot.forEach((doc) => {
          items.push({ id: doc.id, ...doc.data() });
        });
        setData(items);
      },
      (error) => {
        console.error("Error in snapshot:", error);
      }
    );

    return () => unsubscribe();
  }, [collectionName]);

  const switchToOffline = async () => {
    await goOffline();
    setIsOffline(true);
  };

  const switchToOnline = async () => {
    await goOnline();
    setIsOffline(false);
  };

  return { data, isOffline, switchToOffline, switchToOnline };
};