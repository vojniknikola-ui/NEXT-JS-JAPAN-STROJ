import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input: React.FC<InputProps> = ({
  label,
  error,
  className = '',
  ...props
}) => {
  const baseClasses = 'w-full rounded-lg border border-white/20 bg-[#121212] px-4 py-3 text-base sm:text-sm text-neutral-50 placeholder:text-neutral-400 outline-none transition focus:border-[#ff6b00]/60 focus:ring-2 focus:ring-[#ff6b00]/50';

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-[0.7rem] font-semibold uppercase tracking-[0.35em] text-neutral-300">
          {label}
        </label>
      )}
      <input
        aria-invalid={error ? true : undefined}
        aria-describedby={error && props.id ? `${props.id}-error` : undefined}
        className={`${baseClasses} ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/60' : ''} ${className}`}
        {...props}
      />
      {error && (
        <p id={props.id ? `${props.id}-error` : undefined} className="text-sm text-red-300">{error}</p>
      )}
    </div>
  );
};

export default Input;
