import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AuthPanel } from './components/AuthPanel';
import { BrandingPanel } from './components/BrandingPanel';
import { DashboardApp } from './components/DashboardApp';
import {
  fetchUserProfile,
  loginWithEmail,
  registerWithEmail,
  sendPasswordReset,
  subscribeToAuthState,
} from './services/authService';
import type { AuthMode } from './types/auth';
import type { UserProfile } from './types/commute';

function buildFallbackProfile(user: User): UserProfile {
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

export default function App() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;

    if (!user) {
      setProfile(null);
      return;
    }

    fetchUserProfile(user)
      .then((nextProfile) => {
        if (active) {
          setProfile(nextProfile ?? buildFallbackProfile(user));
        }
      })
      .catch(() => {
        if (active) {
          setProfile(buildFallbackProfile(user));
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (!authReady) {
    return (
      <div className="min-h-dvh w-full flex items-center justify-center bg-white text-slate-600">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium">
          <Loader2
            className="h-4.5 w-4.5 animate-spin text-teal-600"
            aria-hidden="true"
          />
          <span>Loading RouteMate…</span>
        </div>
      </div>
    );
  }

  if (user) {
    const activeProfile = profile ?? buildFallbackProfile(user);
    return (
      <DashboardApp
        user={user}
        profile={activeProfile}
        onProfileChange={setProfile}
        onUserRefreshed={(updated) => {
          setUser(updated);
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh w-full bg-white grid grid-cols-1 lg:grid-cols-[minmax(0,48%)_minmax(0,52%)] items-stretch">
      <BrandingPanel />
      <AuthPanel
        mode={mode}
        onModeChange={setMode}
        onLogin={loginWithEmail}
        onRegister={registerWithEmail}
        onResetPassword={sendPasswordReset}
      />
    </div>
  );
}
