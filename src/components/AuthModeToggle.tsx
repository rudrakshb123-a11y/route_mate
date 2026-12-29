interface AuthModeToggleProps {
  mode: 'login' | 'register';
  onChange: (mode: 'login' | 'register') => void;
  disabled?: boolean;
}

export function AuthModeToggle({
  mode,
  onChange,
  disabled = false,
}: AuthModeToggleProps) {
  return (
    <div
      role="tablist"
      aria-label="Authentication mode"
      className="grid grid-cols-2 rounded-lg bg-slate-100 p-1"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'login'}
        disabled={disabled}
        onClick={() => onChange('login')}
        className={`min-h-[40px] rounded-md px-4 text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 disabled:cursor-not-allowed ${
          mode === 'login'
            ? 'bg-white text-navy-900 shadow-sm'
            : 'text-slate-600 hover:text-navy-900'
        }`}
      >
        Log in
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'register'}
        disabled={disabled}
        onClick={() => onChange('register')}
        className={`min-h-[40px] rounded-md px-4 text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 disabled:cursor-not-allowed ${
          mode === 'register'
            ? 'bg-white text-navy-900 shadow-sm'
            : 'text-slate-600 hover:text-navy-900'
        }`}
      >
        Register
      </button>
    </div>
  );
}
