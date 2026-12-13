import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";
import {
  getMessaging,
  getToken,
  isSupported as isMessagingSupported,
  onMessage,
  type MessagePayload,
} from "firebase/messaging";

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    "AIzaSyDNY0VnZE87VUsZYpzYuQE-M97mcSsOeE0",
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    "vaishnavi-beauty-services.firebaseapp.com",
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || "vaishnavi-beauty-services",
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    "vaishnavi-beauty-services.firebasestorage.app",
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "384520268942",
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    "1:384520268942:web:a9ceceaa1f1b9a4d792ddf",
  measurementId:
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-1VYWHHNTGB",
};

export const firebaseApp: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const FIREBASE_VAPID_KEY =
  import.meta.env.VITE_FIREBASE_VAPID_KEY ||
  "BBkjVEHCKxUFogku7TTW2KsM2s9yZT1rP3wSFzcYQuy171CQ_N0WFtm9dAopQh1GUKcOo3ra_ZdeGlBqgH8XONg";

let analyticsPromise: Promise<Analytics | null> | null = null;

export function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === "undefined") {
    return Promise.resolve(null);
  }
  if (!analyticsPromise) {
    analyticsPromise = isSupported()
      .then((supported) => (supported ? getAnalytics(firebaseApp) : null))
      .catch(() => null);
  }
  return analyticsPromise;
}

export async function requestWebPushToken(): Promise<string | null> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return null;
  }

  const supported = await isMessagingSupported().catch(() => false);
  if (!supported) return null;

  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
  if (permission !== "granted") return null;

  const registration =
    "serviceWorker" in navigator
      ? await navigator.serviceWorker
          .register("/firebase-messaging-sw.js")
          .catch(() => undefined)
      : undefined;

  const messaging = getMessaging(firebaseApp);
  return getToken(messaging, {
    vapidKey: FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  }).catch(() => null);
}

export async function subscribeForegroundMessages(
  callback: (payload: MessagePayload) => void
): Promise<(() => void) | null> {
  if (typeof window === "undefined") return null;
  const supported = await isMessagingSupported().catch(() => false);
  if (!supported) return null;
  const messaging = getMessaging(firebaseApp);
  return onMessage(messaging, callback);
}
