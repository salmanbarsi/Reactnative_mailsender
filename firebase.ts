// firebase.ts
import { initializeApp, getApps, FirebaseApp, deleteApp } from "firebase/app";
import { initializeFirestore, persistentLocalCache, memoryLocalCache, CACHE_SIZE_UNLIMITED, Firestore, disableNetwork, enableNetwork,} from "firebase/firestore";
import { teamfirebaseConfig } from "./firebaseConfig";

let app: FirebaseApp;
let db: Firestore;

if (getApps().length === 0) {
  app = initializeApp(teamfirebaseConfig);
} else {
  app = getApps()[0];
}

try {
  db = initializeFirestore(app, {localCache: persistentLocalCache({cacheSizeBytes: 20 * 1024 * 1024,}),});
  console.log("✅ Using persistent local cache (20 MB limit)");
} catch (err) {
  console.warn("⚠️ Falling back to memory cache:", err);
  db = initializeFirestore(app, { localCache: memoryLocalCache() });
}

export async function clearFirestoreCache() {
  try {
    await deleteApp(app);
    console.log("🧹 Firestore cache cleared");
  } catch (e) {
    console.error("❌ Failed to clear cache:", e);
  }
}

// ✅ Offline/Online helpers
export const goOffline = async () => {
  try {
    await disableNetwork(db);
    console.log("[Firestore] Network disabled — now offline");
  } catch (err) {
    console.error("[Firestore] Failed to go offline:", err);
  }
};

export const goOnline = async () => {
  try {
    await enableNetwork(db);
    console.log("[Firestore] Network enabled — syncing online");
  } catch (err) {
    console.error("[Firestore] Failed to go online:", err);
  }
};

export { db };
