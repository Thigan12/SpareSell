import * as React from 'react';

interface FieldWrapperProps {
  label?: string;
  htmlFor?: string;
  error?: string;
  helperText?: string;
  children: React.ReactNode;
}

function FieldWrapper({
  label,
  htmlFor,
  error,
  helperText,
  children,
}: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={htmlFor}
          className="block font-heading font-semibold text-xs text-[#08264B]"
        >
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-xs font-medium text-[#EF1717]" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[#6B7280]">{helperText}</p>
      ) : null}
    </div>
  );
}

const CONTROL_BASE =
  'w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm text-[#08264B] placeholder-[#6B7280] transition focus:outline-none focus:ring-2 focus:ring-[#E6F0FF]';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export function Input({
  label,
  id,
  error,
  helperText,
  className = '',
  ...props
}: InputProps) {
  return (
    <FieldWrapper label={label} htmlFor={id} error={error} helperText={helperText}>
      <input
        id={id}
        className={`${CONTROL_BASE} ${
          error ? 'border-[#EF1717]' : 'border-gray-300 focus:border-[#08264B]'
        } ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export function Select({
  label,
  id,
  error,
  helperText,
  className = '',
  children,
  ...props
}: SelectProps) {
  return (
    <FieldWrapper label={label} htmlFor={id} error={error} helperText={helperText}>
      <select
        id={id}
        className={`${CONTROL_BASE} font-medium ${
          error ? 'border-[#EF1717]' : 'border-gray-300 focus:border-[#08264B]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export function Textarea({
  label,
  id,
  error,
  helperText,
  className = '',
  ...props
}: TextareaProps) {
  return (
    <FieldWrapper label={label} htmlFor={id} error={error} helperText={helperText}>
      <textarea
        id={id}
        className={`${CONTROL_BASE} ${
          error ? 'border-[#EF1717]' : 'border-gray-300 focus:border-[#08264B]'
        } ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}
