import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { evaluatePasswordStrength } from '../utils/cryptoCommon';

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  showStrength?: boolean;
  helperText?: string;
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder = 'Enter encryption password',
  disabled = false,
  showStrength = false,
  helperText,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? evaluatePasswordStrength(value) : null;

  const strengthBarColor =
    !strength || strength.score === 0
      ? 'bg-slate-700'
      : strength.score === 1
        ? 'bg-rose-500'
        : strength.score === 2
          ? 'bg-amber-500'
          : strength.score === 3
            ? 'bg-cyan-400'
            : 'bg-emerald-400';

  const strengthTextColor =
    !strength || strength.score === 0
      ? 'text-slate-400'
      : strength.score === 1
        ? 'text-rose-400'
        : strength.score === 2
          ? 'text-amber-400'
          : strength.score === 3
            ? 'text-cyan-300'
            : 'text-emerald-400';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-slate-200">
          {label}
        </label>
        {strength && value.length > 0 && (
          <span className={`text-xs font-medium ${strengthTextColor}`}>
            Strength: {strength.label}
          </span>
        )}
      </div>

      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="new-password"
          spellCheck={false}
          className="w-full rounded-lg border border-slate-700/90 bg-[#070D19] px-3.5 py-2.5 pr-11 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 disabled:opacity-60 font-mono"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {strength && value.length > 0 && (
        <div className="space-y-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full transition-all duration-200 ${strengthBarColor}`}
              style={{ width: `${(strength.score / 4) * 100}%` }}
            />
          </div>
          <p className="text-xs text-slate-400">{strength.guidance}</p>
        </div>
      )}

      {helperText && (!strength || value.length === 0) && (
        <p className="text-xs text-slate-400">{helperText}</p>
      )}
    </div>
  );
}
