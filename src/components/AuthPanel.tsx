import { useState } from 'react';
import { X } from 'lucide-react';
import type {
  AuthMode,
  AuthSubmissionResult,
  LoginPayload,
  RegisterPayload,
} from '../types/auth';
import { AuthForm } from './AuthForm';
import { AuthModeToggle } from './AuthModeToggle';
import { ForgotPasswordView } from './ForgotPasswordView';
import { RouteMateLogo } from './RouteMateLogo';

interface AuthPanelProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onLogin: (payload: LoginPayload) => Promise<AuthSubmissionResult>;
  onRegister: (payload: RegisterPayload) => Promise<AuthSubmissionResult>;
  onResetPassword: (email: string) => Promise<AuthSubmissionResult>;
}

type InfoDialogType = 'safety' | 'privacy' | null;

export function AuthPanel({
  mode,
  onModeChange,
  onLogin,
  onRegister,
  onResetPassword,
}: AuthPanelProps) {
  const [sharedEmail, setSharedEmail] = useState('');
  const [infoDialog, setInfoDialog] = useState<InfoDialogType>(null);

  return (
    <main className="flex flex-col justify-between bg-white px-6 py-8 sm:px-10 lg:px-14 xl:px-20">
      {/* Compact mobile branding header */}
      <div className="flex items-center justify-between lg:justify-end">
        <div className="lg:hidden">
          <RouteMateLogo variant="dark" size="sm" />
        </div>
        <p className="hidden sm:block text-[13px] text-slate-500">
          Student carpooling network
        </p>
      </div>

      {/* Centered authentication container */}
      <div className="mx-auto w-full max-w-[440px] py-10 lg:py-12">
        {mode === 'forgot-password' ? (
          <ForgotPasswordView
            initialEmail={sharedEmail}
            onBack={() => onModeChange('login')}
            onSubmit={onResetPassword}
          />
        ) : (
          <>
            <div>
              <h2 className="text-[clamp(1.65rem,2.4vw,2rem)] font-bold tracking-[-0.025em] text-navy-900">
                {mode === 'login' ? 'Welcome back' : 'Join your campus network'}
              </h2>
              <p className="mt-2 text-[14.5px] leading-[1.6] text-slate-600">
                {mode === 'login'
                  ? 'Sign in with your RouteMate email and password to view rides and manage requests.'
                  : 'Create your student account to discover shared rides and offer open seats.'}
              </p>
            </div>

            <div className="mt-7">
              <AuthModeToggle
                mode={mode}
                onChange={(nextMode) => onModeChange(nextMode)}
              />
            </div>

            <AuthForm
              mode={mode}
              email={sharedEmail}
              onEmailChange={setSharedEmail}
              onForgotPassword={() => onModeChange('forgot-password')}
              onLogin={onLogin}
              onRegister={onRegister}
            />

            <p className="mt-6 text-center text-[13.5px] text-slate-600">
              {mode === 'login' ? (
                <>
                  New to RouteMate?{' '}
                  <button
                    type="button"
                    onClick={() => onModeChange('register')}
                    className="font-semibold text-teal-700 hover:text-teal-800 hover:underline underline-offset-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 rounded-sm"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => onModeChange('login')}
                    className="font-semibold text-teal-700 hover:text-teal-800 hover:underline underline-offset-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 rounded-sm"
                  >
                    Log in here
                  </button>
                </>
              )}
            </p>
          </>
        )}
      </div>

      {/* Quiet footer */}
      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-slate-100 pt-5 text-[12.5px] text-slate-500">
        <span>RouteMate Campus Commute</span>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setInfoDialog('safety')}
            className="hover:text-navy-900 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 rounded-sm"
          >
            Safety guidelines
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <button
            type="button"
            onClick={() => setInfoDialog('privacy')}
            className="hover:text-navy-900 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 rounded-sm"
          >
            Privacy notice
          </button>
        </div>
      </footer>

      {/* Accessible info dialog */}
      {infoDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rm-info-dialog-title"
          onClick={() => setInfoDialog(null)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-slate-200"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3
                id="rm-info-dialog-title"
                className="text-lg font-bold text-navy-900"
              >
                {infoDialog === 'safety'
                  ? 'Campus ride safety guidelines'
                  : 'Account & privacy notice'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoDialog(null)}
                aria-label="Close dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-navy-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-[1.6] text-slate-600">
              {infoDialog === 'safety'
                ? 'Confirm pickup points in well-lit campus zones, verify the driver and vehicle details inside your ride request before departing, and share your commute schedule with a trusted contact.'
                : 'RouteMate stores account profiles, ride listings, and seat requests in your configured Firebase backend. Your password is handled directly by Firebase Authentication and never saved in plain text.'}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoDialog(null)}
                className="min-h-[40px] rounded-lg bg-navy-900 px-5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
