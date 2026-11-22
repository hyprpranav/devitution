// Firebase Service Configuration
// Supports environment variables or manual config in settings
// Gracefully operates in mock/offline mode when credentials are not configured

export interface FirebaseConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

const getStoredFirebaseConfig = (): FirebaseConfig => {
  try {
    const saved = localStorage.getItem('devitution_firebase_config');
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Error reading firebase config', e);
  }
  return {
    apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY || '',
    authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: (import.meta as any).env?.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: (import.meta as any).env?.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: (import.meta as any).env?.VITE_FIREBASE_APP_ID || '',
  };
};

export const FirebaseService = {
  getConfig: (): FirebaseConfig => getStoredFirebaseConfig(),
  
  saveConfig: (config: FirebaseConfig) => {
    localStorage.setItem('devitution_firebase_config', JSON.stringify(config));
  },

  isConfigured: (): boolean => {
    const config = getStoredFirebaseConfig();
    return Boolean(config.apiKey && config.projectId);
  },
};
