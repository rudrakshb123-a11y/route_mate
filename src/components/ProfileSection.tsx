import { useEffect, useState, type FormEvent } from 'react';
import {
  Loader2,
  MailCheck,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { UserRoleType } from '../types/auth';
import type { UserProfile } from '../types/commute';
import { formatShortDate } from '../utils/formatters';

interface ProfileSectionProps {
  profile: UserProfile;
  onSaveProfile: (updates: {
    fullname: string;
    institution: string;
    userType: UserRoleType;
  }) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  resendingVerification: boolean;
  refreshingVerification: boolean;
}

const ROLE_OPTIONS: { value: UserRoleType; label: string }[] = [
  { value: 'passenger', label: 'Rider' },
  { value: 'driver', label: 'Driver' },
  { value: 'both', label: 'Both' },
];

export function ProfileSection({
  profile,
  onSaveProfile,
  onResendVerification,
  onRefreshVerification,
  resendingVerification,
  refreshingVerification,
}: ProfileSectionProps) {
  const [fullname, setFullname] = useState(profile.fullname);
  const [institution, setInstitution] = useState(profile.institution);
  const [userType, setUserType] = useState<UserRoleType>(profile.userType);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFullname(profile.fullname);
    setInstitution(profile.institution);
    setUserType(profile.userType);
  }, [profile.uid, profile.fullname, profile.institution, profile.userType]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (fullname.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (institution.trim().length < 2) {
      setError('Enter your college or university.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSaveProfile({
        fullname: fullname.trim(),
        institution: institution.trim(),
        userType,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save profile changes.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* Verification card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-navy-900">
          Campus verification status
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {profile.email} · Member since {formatShortDate(profile.createdAt)}
        </p>

        <div className="mt-4">
          {profile.verified ? (
            <div className="flex items-start gap-3 rounded-lg border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm text-teal-900">
              <MailCheck
                className="h-5 w-5 text-teal-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Verified student account</p>
                <p className="mt-0.5 text-teal-800/90">
                  Your institutional email is verified in Firebase project
                  routemate-24.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                <ShieldAlert
                  className="h-5 w-5 text-amber-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">Verification link pending</p>
                  <p className="mt-0.5 text-amber-900/90">
                    Open the email sent to your inbox, then click Refresh status
                    below.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onResendVerification}
                  disabled={resendingVerification}
                  className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 text-sm font-semibold text-white hover:bg-navy-800 cursor-pointer whitespace-nowrap disabled:opacity-65"
                >
                  {resendingVerification && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  Resend verification email
                </button>
                <button
                  type="button"
                  onClick={onRefreshVerification}
                  disabled={refreshingVerification}
                  className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap disabled:opacity-65"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${refreshingVerification ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Refresh status
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Profile edit form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-navy-900">Profile details</h2>
        <p className="mt-1 text-sm text-slate-600">
          Updates are saved directly to your Firestore users document.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="profile-fullname"
              className="block text-sm font-medium text-navy-900"
            >
              Full name
            </label>
            <input
              id="profile-fullname"
              type="text"
              value={fullname}
              onChange={(event) => setFullname(event.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-[14.5px] text-navy-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="profile-institution"
              className="block text-sm font-medium text-navy-900"
            >
              Institution
            </label>
            <input
              id="profile-institution"
              type="text"
              value={institution}
              onChange={(event) => setInstitution(event.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-[14.5px] text-navy-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-navy-900">
              Primary role
            </span>
            <div
              role="radiogroup"
              aria-label="Primary role"
              className="mt-1.5 grid grid-cols-3 rounded-lg bg-slate-100 p-1"
            >
              {ROLE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={userType === option.value}
                  onClick={() => setUserType(option.value)}
                  className={`min-h-[40px] rounded-md px-3 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    userType === option.value
                      ? 'bg-white text-navy-900 shadow-sm'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-teal-600 px-6 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer disabled:opacity-65 whitespace-nowrap"
            >
              {saving && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Save profile
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
