import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Loader2,
  Mail,
} from 'lucide-react';
import type { AuthFeedback, AuthSubmissionResult } from '../types/auth';

interface ForgotPasswordViewProps {
  initialEmail?: string;
  onBack: () => void;
  onSubmit: (email: string) => Promise<AuthSubmissionResult>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordView({
  initialEmail = '',
  onBack,
  onSubmit,
}: ForgotPasswordViewProps) {
  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setFieldError('Enter your registered email address.');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setFieldError('Enter a valid email address.');
      return;
    }

    setFieldError(null);
    setFeedback(null);
    setSubmitting(true);

    try {
      const result = await onSubmit(trimmed);
      if (result.feedback) {
        setFeedback(result.feedback);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-rm-in">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 rounded-sm"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to log in
      </button>

      <div className="mt-6">
        <h2 className="text-[1.75rem] font-bold tracking-[-0.025em] text-navy-900">
          Reset your password
        </h2>
        <p className="mt-2 text-[14.5px] leading-[1.6] text-slate-600">
          Enter the email linked to your RouteMate account and we will send a
          password reset link.
        </p>
      </div>

      {feedback && (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`mt-6 flex items-start gap-3 rounded-lg border px-4 py-3 text-[13.5px] leading-[1.5] ${
            feedback.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : feedback.tone === 'success'
                ? 'border-teal-200 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-slate-50 text-slate-800'
          }`}
        >
          {feedback.tone === 'error' ? (
            <AlertCircle className="h-4.5 w-4.5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          ) : feedback.tone === 'success' ? (
            <CheckCircle2 className="h-4.5 w-4.5 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Info className="h-4.5 w-4.5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div>
            <p className="font-semibold">{feedback.title}</p>
            <p className="mt-0.5 opacity-90">{feedback.message}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="reset-email"
            className="block text-sm font-medium text-navy-900"
          >
            Email address
          </label>
          <div className="relative mt-1.5">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="reset-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldError) setFieldError(null);
              }}
              placeholder="name@university.edu"
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? 'reset-email-error' : undefined}
              className={`w-full min-h-[46px] rounded-lg border bg-white pl-10 pr-3.5 text-[15px] text-navy-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                fieldError
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-slate-300 focus:border-teal-600 focus:ring-teal-600/20'
              }`}
            />
          </div>
          {fieldError && (
            <p
              id="reset-email-error"
              role="alert"
              className="mt-1.5 text-[13px] font-medium text-red-600"
            >
              {fieldError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-6 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-teal-700 active:bg-teal-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 focus-visible:ring-offset-2 disabled:opacity-65 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {submitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          {submitting ? 'Sending reset link…' : 'Send reset link'}
        </button>
      </form>
    </div>
  );
}
