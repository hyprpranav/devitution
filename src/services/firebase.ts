// Firebase Service Configuration & Initialization
// Connected to Firebase project: devitution-c111a
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

export interface FirebaseConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

const DEFAULT_FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: "AIzaSyB1ul_42tSNJghTZDzC2TzSGoY0pqNd7u0",
  authDomain: "devitution-c111a.firebaseapp.com",
  projectId: "devitution-c111a",
  storageBucket: "devitution-c111a.firebasestorage.app",
  messagingSenderId: "872427861484",
  appId: "1:872427861484:web:65ab16ef0672cfe6f37cc9",
};

const getFirebaseConfig = (): FirebaseConfig => ({
    apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY || DEFAULT_FIREBASE_CONFIG.apiKey,
    authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN || DEFAULT_FIREBASE_CONFIG.authDomain,
    projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_CONFIG.projectId,
    storageBucket: (import.meta as any).env?.VITE_FIREBASE_STORAGE_BUCKET || DEFAULT_FIREBASE_CONFIG.storageBucket,
    messagingSenderId: (import.meta as any).env?.VITE_FIREBASE_MESSAGING_SENDER_ID || DEFAULT_FIREBASE_CONFIG.messagingSenderId,
    appId: (import.meta as any).env?.VITE_FIREBASE_APP_ID || DEFAULT_FIREBASE_CONFIG.appId,
  });

export const FirebaseService = {
  getConfig: (): FirebaseConfig => getFirebaseConfig(),

  isConfigured: (): boolean => {
    const config = getFirebaseConfig();
    return Boolean(config.apiKey && config.projectId);
  },
};

// Initialize Firebase App instance
const activeConfig = getFirebaseConfig();
export const firebaseApp = !getApps().length
  ? initializeApp(activeConfig as any)
  : getApp();

const appCheckSiteKey = (import.meta as any).env?.VITE_FIREBASE_APPCHECK_SITE_KEY;
export const appCheck = appCheckSiteKey
  ? initializeAppCheck(firebaseApp, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    })
  : null;
export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);
export const storage = getStorage(firebaseApp);
export const functions = getFunctions(firebaseApp, 'us-central1');
