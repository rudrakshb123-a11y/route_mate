import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Info,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import type {
  AuthFeedback,
  AuthSubmissionResult,
  LoginPayload,
  RegisterPayload,
  UserRoleType,
} from '../types/auth';

interface AuthFormProps {
  mode: 'login' | 'register';
  email: string;
  onEmailChange: (value: string) => void;
  onForgotPassword: () => void;
  onLogin: (payload: LoginPayload) => Promise<AuthSubmissionResult>;
  onRegister: (payload: RegisterPayload) => Promise<AuthSubmissionResult>;
}

interface FieldErrors {
  fullname?: string;
  institution?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_TYPE_OPTIONS: { value: UserRoleType; label: string }[] = [
  { value: 'passenger', label: 'Rider' },
  { value: 'driver', label: 'Driver' },
  { value: 'both', label: 'Both' },
];

function isAcademicDomain(email: string): boolean {
  const domain = email.trim().toLowerCase().split('@')[1] ?? '';
  return (
    domain.endsWith('.edu') ||
    domain.includes('.edu.') ||
    domain.includes('.ac.')
  );
}

export function AuthForm({
  mode,
  email,
  onEmailChange,
  onForgotPassword,
  onLogin,
  onRegister,
}: AuthFormProps) {
  const isRegister = mode === 'register';

  const [fullname, setFullname] = useState('');
  const [institution, setInstitution] = useState('');
  const [userType, setUserType] = useState<UserRoleType>('passenger');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailTrimmed = email.trim();
  const hasAcademicHint =
    isRegister &&
    emailTrimmed.length > 0 &&
    EMAIL_PATTERN.test(emailTrimmed) &&
    !isAcademicDomain(emailTrimmed);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};

    if (isRegister) {
      if (fullname.trim().length < 2) {
        next.fullname = 'Enter your full name.';
      }
      if (institution.trim().length < 2) {
        next.institution = 'Enter your college or university.';
      }
    }

    if (!emailTrimmed) {
      next.email = 'Enter your email address.';
    } else if (!EMAIL_PATTERN.test(emailTrimmed)) {
      next.email = 'Enter a valid email address.';
    }

    if (!password) {
      next.password = 'Enter your password.';
    } else if (isRegister && password.length < 6) {
      next.password = 'Use at least 6 characters for your password.';
    }

    if (isRegister) {
      if (!confirmPassword) {
        next.confirmPassword = 'Confirm your password.';
      } else if (confirmPassword !== password) {
        next.confirmPassword = 'Passwords do not match.';
      }
    }

    return next;
  };

  const clearError = (key: keyof FieldErrors) => {
    if (!errors[key]) return;
    setErrors((prev) => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback(null);
      return;
    }

    setErrors({});
    setFeedback(null);
    setSubmitting(true);

    try {
      const result = isRegister
        ? await onRegister({
            fullname: fullname.trim(),
            institution: institution.trim(),
            userType,
            email: emailTrimmed,
            password,
          })
        : await onLogin({
            email: emailTrimmed,
            password,
          });

      if (result.feedback) {
        setFeedback(result.feedback);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputBaseClass = (hasError: boolean, rightPad = 'pr-3.5') =>
    `w-full min-h-[46px] rounded-lg border bg-white pl-10 ${rightPad} text-[15px] text-navy-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
        : 'border-slate-300 focus:border-teal-600 focus:ring-teal-600/20'
    }`;

  return (
    <form
      key={mode}
      onSubmit={handleSubmit}
      noValidate
      className="animate-rm-in mt-6 space-y-4.5"
    >
      {feedback && (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-[13.5px] leading-[1.5] ${
            feedback.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : feedback.tone === 'success'
                ? 'border-teal-200 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-slate-50 text-slate-800'
          }`}
        >
          {feedback.tone === 'error' ? (
            <AlertCircle
              className="h-4.5 w-4.5 text-red-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : feedback.tone === 'success' ? (
            <CheckCircle2
              className="h-4.5 w-4.5 text-teal-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <Info
              className="h-4.5 w-4.5 text-teal-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <div>
            <p className="font-semibold">{feedback.title}</p>
            <p className="mt-0.5 opacity-90">{feedback.message}</p>
          </div>
        </div>
      )}

      {isRegister && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="auth-full-name"
                className="block text-sm font-medium text-navy-900"
              >
                Full name
              </label>
              <div className="relative mt-1.5">
                <User
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-full-name"
                  name="fullname"
                  type="text"
                  autoComplete="name"
                  value={fullname}
                  onChange={(event) => {
                    setFullname(event.target.value);
                    clearError('fullname');
                  }}
                  placeholder="Ananya Verma"
                  aria-invalid={Boolean(errors.fullname)}
                  aria-describedby={
                    errors.fullname ? 'auth-full-name-error' : undefined
                  }
                  className={inputBaseClass(Boolean(errors.fullname))}
                />
              </div>
              {errors.fullname && (
                <p
                  id="auth-full-name-error"
                  role="alert"
                  className="mt-1.5 text-[13px] font-medium text-red-600"
                >
                  {errors.fullname}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-institution"
                className="block text-sm font-medium text-navy-900"
              >
                Institution
              </label>
              <div className="relative mt-1.5">
                <GraduationCap
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-institution"
                  name="institution"
                  type="text"
                  autoComplete="organization"
                  value={institution}
                  onChange={(event) => {
                    setInstitution(event.target.value);
                    clearError('institution');
                  }}
                  placeholder="State University"
                  aria-invalid={Boolean(errors.institution)}
                  aria-describedby={
                    errors.institution ? 'auth-institution-error' : undefined
                  }
                  className={inputBaseClass(Boolean(errors.institution))}
                />
              </div>
              {errors.institution && (
                <p
                  id="auth-institution-error"
                  role="alert"
                  className="mt-1.5 text-[13px] font-medium text-red-600"
                >
                  {errors.institution}
                </p>
              )}
            </div>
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
              {USER_TYPE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={userType === option.value}
                  onClick={() => setUserType(option.value)}
                  className={`min-h-[38px] rounded-md px-3 text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 ${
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
        </div>
      )}

      <div>
        <label
          htmlFor="auth-email"
          className="block text-sm font-medium text-navy-900"
        >
          {isRegister ? 'University email' : 'Email address'}
        </label>
        <div className="relative mt-1.5">
          <Mail
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              onEmailChange(event.target.value);
              clearError('email');
            }}
            placeholder="name@university.edu"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={
              errors.email
                ? 'auth-email-error'
                : hasAcademicHint
                  ? 'auth-email-hint'
                  : undefined
            }
            className={inputBaseClass(Boolean(errors.email))}
          />
        </div>
        {errors.email ? (
          <p
            id="auth-email-error"
            role="alert"
            className="mt-1.5 text-[13px] font-medium text-red-600"
          >
            {errors.email}
          </p>
        ) : (
          hasAcademicHint && (
            <p
              id="auth-email-hint"
              className="mt-1.5 text-[12.5px] leading-[1.45] text-slate-600"
            >
              Use your institutional address (such as .edu or .ac) to qualify
              for faster campus verification.
            </p>
          )
        )}
      </div>

      <div>
        <div className="flex items-center justify-between gap-4">
          <label
            htmlFor="auth-password"
            className="block text-sm font-medium text-navy-900"
          >
            Password
          </label>
          {!isRegister && (
            <button
              type="button"
              onClick={onForgotPassword}
              className="text-[13px] font-medium text-teal-700 hover:text-teal-800 hover:underline underline-offset-2 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 rounded-sm"
            >
              Forgot password?
            </button>
          )}
        </div>
        <div className="relative mt-1.5">
          <Lock
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="auth-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearError('password');
            }}
            placeholder={
              isRegister ? 'Minimum 6 characters' : 'Enter your password'
            }
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? 'auth-password-error' : undefined
            }
            className={inputBaseClass(Boolean(errors.password), 'pr-11')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-navy-900 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {errors.password && (
          <p
            id="auth-password-error"
            role="alert"
            className="mt-1.5 text-[13px] font-medium text-red-600"
          >
            {errors.password}
          </p>
        )}
      </div>

      {isRegister && (
        <div>
          <label
            htmlFor="auth-confirm-password"
            className="block text-sm font-medium text-navy-900"
          >
            Confirm password
          </label>
          <div className="relative mt-1.5">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="auth-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                clearError('confirmPassword');
              }}
              placeholder="Re-enter your password"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword
                  ? 'auth-confirm-password-error'
                  : undefined
              }
              className={inputBaseClass(
                Boolean(errors.confirmPassword),
                'pr-11',
              )}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? 'Hide confirm password'
                  : 'Show confirm password'
              }
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-navy-900 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p
              id="auth-confirm-password-error"
              role="alert"
              className="mt-1.5 text-[13px] font-medium text-red-600"
            >
              {errors.confirmPassword}
            </p>
          )}
        </div>
      )}

      {/* Campus verification notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-3 text-[12.5px] leading-[1.5] text-slate-600">
        <ShieldCheck
          className="h-4 w-4 text-teal-600 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p>
          <span className="font-semibold text-navy-900">
            Campus verification:
          </span>{' '}
          {isRegister
            ? 'New accounts receive a verification email before requesting or publishing shared rides.'
            : 'Ride access is restricted to verified RouteMate student accounts.'}
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-6 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-teal-700 active:bg-teal-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 focus-visible:ring-offset-2 disabled:opacity-65 disabled:cursor-not-allowed whitespace-nowrap"
      >
        {submitting && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        )}
        {submitting
          ? isRegister
            ? 'Creating account…'
            : 'Signing in…'
          : isRegister
            ? 'Create student account'
            : 'Log in to RouteMate'}
      </button>
    </form>
  );
}
