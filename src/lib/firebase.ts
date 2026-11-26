// Owner-editor Firebase setup. Public web config only (not secrets); security comes from Firestore Rules.
// Imported only by the admin island, so the customer page never loads the Firebase SDK.
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';

const vars = import.meta.env;
export const firebaseConfig = {
  apiKey: vars.PUBLIC_FIREBASE_API_KEY as string | undefined,
  authDomain: vars.PUBLIC_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: vars.PUBLIC_FIREBASE_PROJECT_ID as string | undefined,
};
export const isConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId);

let app: FirebaseApp | undefined;
export const getApp = (): FirebaseApp => (app ??= initializeApp(firebaseConfig));
export const getDb = (): Firestore => getFirestore(getApp());
