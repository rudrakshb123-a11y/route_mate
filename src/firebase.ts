import {
  FirebaseError,
  getApp,
  getApps,
  initializeApp,
  type FirebaseApp,
} from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';

/**
 * Existing Firestore collection names in project `routemate-24`.
 */
export const COLLECTIONS = {
  users: 'users',
  rides: 'rides',
  rideRequests: 'rideRequests',
} as const;

export const FIREBASE_CONFIG_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

function cleanEnvValue(value: string | undefined): string {
  if (!value) return '';
  return value
    .trim()
    .replace(/,$/, '')
    .replace(/^['"]|['"]$/g, '')
    .trim();
}

function isPlaceholderValue(value: string): boolean {
  const upper = value.toUpperCase();
  return (
    !value ||
    upper.startsWith('MY_') ||
    upper.startsWith('YOUR_') ||
    upper === 'REPLACE_ME'
  );
}

const firebaseConfig = {
  apiKey: cleanEnvValue(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnvValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId:
    cleanEnvValue(import.meta.env.VITE_FIREBASE_PROJECT_ID) || 'routemate-24',
  storageBucket: cleanEnvValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnvValue(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  ),
  appId: cleanEnvValue(import.meta.env.VITE_FIREBASE_APP_ID),
};

const databaseId = cleanEnvValue(import.meta.env.VITE_FIREBASE_DATABASE_ID);

export const activeProjectId = firebaseConfig.projectId;
export const activeDatabaseId = databaseId || '(default)';

export function isFirestoreOfflineError(error: unknown): boolean {
  if (error instanceof FirebaseError && error.code === 'unavailable') {
    return true;
  }
  const message =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    message.includes('the client is offline') ||
    message.includes('client is offline') ||
    message.includes('failed to get document because the client is offline')
  );
}

export const missingFirebaseEnvKeys: string[] = [
  isPlaceholderValue(firebaseConfig.apiKey) ? 'VITE_FIREBASE_API_KEY' : null,
  isPlaceholderValue(firebaseConfig.authDomain)
    ? 'VITE_FIREBASE_AUTH_DOMAIN'
    : null,
  isPlaceholderValue(firebaseConfig.projectId)
    ? 'VITE_FIREBASE_PROJECT_ID'
    : null,
  isPlaceholderValue(firebaseConfig.storageBucket)
    ? 'VITE_FIREBASE_STORAGE_BUCKET'
    : null,
  isPlaceholderValue(firebaseConfig.messagingSenderId)
    ? 'VITE_FIREBASE_MESSAGING_SENDER_ID'
    : null,
  isPlaceholderValue(firebaseConfig.appId) ? 'VITE_FIREBASE_APP_ID' : null,
].filter((key): key is string => Boolean(key));

export const isFirebaseConfigured = missingFirebaseEnvKeys.length === 0;

function createFirestoreInstance(
  firebaseApp: FirebaseApp,
  targetDatabaseId: string,
): Firestore {
  const settings = {
    experimentalForceLongPolling: true,
    ignoreUndefinedProperties: true,
  };

  try {
    return targetDatabaseId
      ? initializeFirestore(firebaseApp, settings, targetDatabaseId)
      : initializeFirestore(firebaseApp, settings);
  } catch {
    return targetDatabaseId
      ? getFirestore(firebaseApp, targetDatabaseId)
      : getFirestore(firebaseApp);
  }
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  authInstance = getAuth(appInstance);
  dbInstance = createFirestoreInstance(appInstance, databaseId);
}

export const app = appInstance;
export const auth = authInstance;
export const db = dbInstance;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const currentUser = auth?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };

  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof FirebaseError) {
      // A permission-denied or not-found response confirms Firestore is reachable.
      if (error.code === 'permission-denied' || error.code === 'not-found') {
        return;
      }
      if (
        error.code === 'unavailable' ||
        error.message.toLowerCase().includes('the client is offline')
      ) {
        console.warn(
          `Firestore could not reach project "${firebaseConfig.projectId}"` +
            `${databaseId ? ` (database "${databaseId}")` : ' (default database)'}. ` +
            'Verify your VITE_FIREBASE_* values, Firestore database ID, and network/API key domain restrictions.',
        );
      }
    }
  }
}

void testConnection();
