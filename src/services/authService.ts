import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  activeDatabaseId,
  activeProjectId,
  auth,
  COLLECTIONS,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  isFirestoreOfflineError,
  missingFirebaseEnvKeys,
  OperationType,
} from '../firebase';
import type {
  AuthSubmissionResult,
  LoginPayload,
  RegisterPayload,
  UserRoleType,
} from '../types/auth';
import type { UserProfile } from '../types/commute';

function getNotConfiguredResult(): AuthSubmissionResult {
  const missing =
    missingFirebaseEnvKeys.length > 0
      ? ` Missing keys: ${missingFirebaseEnvKeys.join(', ')}.`
      : '';
  return {
    ok: false,
    feedback: {
      tone: 'info',
      title: 'Firebase web app config required',
      message: `Add your existing routemate-24 web app configuration to your environment variables before signing in.${missing}`,
    },
  };
}

export function extractReadableError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Incorrect email or password. Double-check your details and try again.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Try logging in instead.';
      case 'auth/invalid-email':
        return 'Enter a valid email address.';
      case 'auth/weak-password':
        return 'Choose a stronger password with at least 6 characters.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Contact campus support for help.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a few minutes before trying again.';
      case 'auth/network-request-failed':
        return 'Network error. Check your internet connection and try again.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not enabled in Firebase Authentication for routemate-24.';
      case 'permission-denied':
        return 'Permission denied by Firestore security rules. Make sure your account is verified and allowed to perform this action.';
      case 'unavailable':
        return 'Unable to reach Firestore right now. Check your connection and try again.';
      default:
        return error.message;
    }
  }
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message) as { error?: unknown };
      if (typeof parsed?.error === 'string' && parsed.error.length > 0) {
        return parsed.error;
      }
    } catch {
      // Plain Error message.
    }
    return error.message;
  }
  return fallback;
}

function parseTimestamp(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function parseUserType(value: unknown): UserRoleType {
  if (value === 'driver' || value === 'passenger' || value === 'both') {
    return value;
  }
  return 'passenger';
}

export function subscribeToAuthState(
  callback: (user: User | null) => void,
): Unsubscribe {
  if (!auth || !isFirebaseConfigured) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function loginWithEmail(
  payload: LoginPayload,
): Promise<AuthSubmissionResult> {
  if (!auth || !isFirebaseConfigured) {
    return getNotConfiguredResult();
  }

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      payload.email,
      payload.password,
    );

    if (credential.user.emailVerified && db) {
      try {
        await updateDoc(doc(db, COLLECTIONS.users, credential.user.uid), {
          verified: true,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking sync if profile does not exist yet or rules restrict update.
      }
    }

    if (!credential.user.emailVerified) {
      return {
        ok: true,
        feedback: {
          tone: 'info',
          title: 'Campus verification pending',
          message:
            'You are signed in, but your email address has not been verified yet.',
        },
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      feedback: {
        tone: 'error',
        title: 'Unable to log in',
        message: extractReadableError(error),
      },
    };
  }
}

export async function registerWithEmail(
  payload: RegisterPayload,
): Promise<AuthSubmissionResult> {
  if (!auth || !db || !isFirebaseConfigured) {
    return getNotConfiguredResult();
  }

  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      payload.email,
      payload.password,
    );

    await updateProfile(credential.user, {
      displayName: payload.fullname,
    });

    const userDocPath = `${COLLECTIONS.users}/${credential.user.uid}`;
    try {
      await setDoc(
        doc(db, COLLECTIONS.users, credential.user.uid),
        {
          fullname: payload.fullname,
          email: payload.email,
          institution: payload.institution,
          userType: payload.userType,
          verified: credential.user.emailVerified,
          createdAt: serverTimestamp(),
        },
        { merge: true },
      );
    } catch (firestoreError) {
      handleFirestoreError(firestoreError, OperationType.WRITE, userDocPath);
    }

    await sendEmailVerification(credential.user);

    return {
      ok: true,
      feedback: {
        tone: 'success',
        title: 'Account created',
        message:
          'A campus verification email has been sent to your inbox. Please verify your email before requesting or posting rides.',
      },
    };
  } catch (error) {
    return {
      ok: false,
      feedback: {
        tone: 'error',
        title: 'Unable to create account',
        message: extractReadableError(error),
      },
    };
  }
}

export async function sendPasswordReset(
  email: string,
): Promise<AuthSubmissionResult> {
  if (!auth || !isFirebaseConfigured) {
    return getNotConfiguredResult();
  }

  try {
    await sendPasswordResetEmail(auth, email);
    return {
      ok: true,
      feedback: {
        tone: 'success',
        title: 'Reset email sent',
        message: `Check ${email} for instructions to reset your RouteMate password.`,
      },
    };
  } catch (error) {
    return {
      ok: false,
      feedback: {
        tone: 'error',
        title: 'Could not send reset link',
        message: extractReadableError(error),
      },
    };
  }
}

export async function resendCampusVerification(
  user: User,
): Promise<AuthSubmissionResult> {
  try {
    await sendEmailVerification(user);
    return {
      ok: true,
      feedback: {
        tone: 'success',
        title: 'Verification email sent',
        message: `A fresh verification link has been sent to ${user.email ?? 'your email address'}.`,
      },
    };
  } catch (error) {
    return {
      ok: false,
      feedback: {
        tone: 'error',
        title: 'Could not resend email',
        message: extractReadableError(error),
      },
    };
  }
}

export async function refreshCurrentUser(): Promise<User | null> {
  if (!auth?.currentUser) return null;
  await reload(auth.currentUser);
  const current = auth.currentUser;

  if (current.emailVerified && db) {
    try {
      await setDoc(
        doc(db, COLLECTIONS.users, current.uid),
        { verified: true },
        { merge: true },
      );
    } catch {
      // Non-blocking sync; Auth state remains authoritative for emailVerified.
    }
  }

  return current;
}

export async function fetchUserProfile(
  user: User,
): Promise<UserProfile | null> {
  if (!db) return null;
  const userDocPath = `${COLLECTIONS.users}/${user.uid}`;
  const docRef = doc(db, COLLECTIONS.users, user.uid);

  const readSnapshot = async () => {
    try {
      return await getDoc(docRef);
    } catch (firstError) {
      if (!isFirestoreOfflineError(firstError)) {
        throw firstError;
      }
      await new Promise((resolve) => setTimeout(resolve, 650));
      return await getDoc(docRef);
    }
  };

  try {
    const snapshot = await readSnapshot();
    if (!snapshot.exists()) {
      return {
        uid: user.uid,
        fullname: user.displayName ?? user.email?.split('@')[0] ?? 'Student',
        email: user.email ?? '',
        institution: '',
        userType: 'passenger',
        verified: user.emailVerified,
        createdAt: null,
      };
    }

    const data = snapshot.data();
    const fullname =
      typeof data.fullname === 'string' && data.fullname.trim()
        ? data.fullname
        : typeof data.fullName === 'string' && data.fullName.trim()
          ? data.fullName
          : typeof data.name === 'string' && data.name.trim()
            ? data.name
            : (user.displayName ?? user.email?.split('@')[0] ?? 'Student');

    const institution =
      typeof data.institution === 'string'
        ? data.institution
        : typeof data.campus === 'string'
          ? data.campus
          : '';

    return {
      uid: user.uid,
      fullname,
      email: typeof data.email === 'string' ? data.email : (user.email ?? ''),
      institution,
      userType: parseUserType(data.userType),
      verified: Boolean(user.emailVerified || data.verified === true),
      createdAt: parseTimestamp(data.createdAt),
    };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn(
        `Unable to reach Firestore document "${userDocPath}" in project "${activeProjectId}" (database "${activeDatabaseId}"). ` +
          'Check that Firestore is created, VITE_FIREBASE_DATABASE_ID matches your database ID, and network access to firestore.googleapis.com is allowed.',
      );
      return null;
    }
    handleFirestoreError(error, OperationType.GET, userDocPath);
  }
}

export async function updateUserProfile(
  user: User,
  updates: {
    fullname: string;
    institution: string;
    userType: UserRoleType;
  },
): Promise<UserProfile> {
  if (!db) {
    throw new Error('Firestore is not configured.');
  }

  const cleanName = updates.fullname.trim();
  const cleanInstitution = updates.institution.trim();
  const userDocPath = `${COLLECTIONS.users}/${user.uid}`;

  await updateProfile(user, { displayName: cleanName });

  try {
    await setDoc(
      doc(db, COLLECTIONS.users, user.uid),
      {
        fullname: cleanName,
        email: user.email ?? '',
        institution: cleanInstitution,
        userType: updates.userType,
        verified: user.emailVerified,
      },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userDocPath);
  }

  const refreshed = await fetchUserProfile(user);
  return (
    refreshed ?? {
      uid: user.uid,
      fullname: cleanName,
      email: user.email ?? '',
      institution: cleanInstitution,
      userType: updates.userType,
      verified: user.emailVerified,
      createdAt: null,
    }
  );
}

export async function logoutCurrentUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}
