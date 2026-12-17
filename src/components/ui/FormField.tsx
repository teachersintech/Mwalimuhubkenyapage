import React from 'react';

interface BaseFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
}

export interface InputFieldProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {}

export function InputField({
  id,
  label,
  required,
  hint,
  error,
  className = '',
  ...rest
}: InputFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#102B55] mb-1.5">
        {label}
        {required ? ' *' : ''}
      </label>
      <input
        id={id}
        required={required}
        className={`w-full min-h-[44px] px-3.5 py-2 text-sm bg-white text-[#172033] border rounded-lg focus:outline-none focus:border-[#2563EB] ${
          error ? 'border-rose-400' : 'border-slate-300'
        } ${className}`}
        {...rest}
      />
      {hint && !error && <p className="mt-1 text-xs text-[#64748B]">{hint}</p>}
      {error && <p className="mt-1 text-xs text-rose-700">{error}</p>}
    </div>
  );
}

export interface TextareaFieldProps
  extends BaseFieldProps,
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {}

export function TextareaField({
  id,
  label,
  required,
  hint,
  error,
  className = '',
  ...rest
}: TextareaFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#102B55] mb-1.5">
        {label}
        {required ? ' *' : ''}
      </label>
      <textarea
        id={id}
        required={required}
        className={`w-full px-3.5 py-2.5 text-sm bg-white text-[#172033] border rounded-lg focus:outline-none focus:border-[#2563EB] ${
          error ? 'border-rose-400' : 'border-slate-300'
        } ${className}`}
        {...rest}
      />
      {hint && !error && <p className="mt-1 text-xs text-[#64748B]">{hint}</p>}
      {error && <p className="mt-1 text-xs text-rose-700">{error}</p>}
    </div>
  );
}
