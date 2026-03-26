import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const formatPrivateKey = (key?: string) => {
  if (!key || key.includes('...')) return undefined;
  return key.replace(/\\n/g, '\n');
};

const privateKey = formatPrivateKey(process.env.FIREBASE_PRIVATE_KEY);

if (getApps().length === 0 && privateKey) {
  try {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
    });
  } catch (error) {
    console.warn('Failed to initialize Firebase Admin SDK:', error);
  }
}

export const adminDb = getApps().length > 0 ? getFirestore() : null;
