import {
  cloneElement,
  forwardRef,
  isValidElement,
  InputHTMLAttributes,
  ReactElement,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  useId,
} from 'react';

interface FormFieldProps {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

/** Détecte si className contient déjà une classe de largeur Tailwind (w-*). */
const hasCustomWidth = (cn?: string): boolean => /\bw-\S+/.test(cn || '');

export const FormField = forwardRef<HTMLDivElement, FormFieldProps>(
  ({ label, error, required, hint, children, className }, ref) => {
    const generatedId = useId();
    const child = isValidElement(children)
      ? (children as ReactElement<{ id?: string; error?: string; 'aria-describedby'?: string; required?: boolean }>)
      : null;
    const inputId = child?.props.id || generatedId;
    const describedBy = error ? `${inputId}-error` : child?.props['aria-describedby'];

    return (
      <div ref={ref} className={`flex flex-col gap-1.5 ${className || ''}`}>
        <label htmlFor={inputId} className="text-xs font-medium text-text-secondary flex items-center gap-1">
          {label}
          {required && <span className="text-danger" aria-hidden="true">*</span>}
          {hint && <span className="text-text-muted ml-auto">{hint}</span>}
        </label>
        {child
          ? cloneElement(child, {
              id: inputId,
              error,
              required,
              'aria-describedby': describedBy,
            })
          : children}
        {error && <p id={`${inputId}-error`} className="text-xs text-danger" role="alert">{error}</p>}
      </div>
    );
  }
);

FormField.displayName = 'FormField';

export interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  ({ error, className = '', disabled, readOnly, ...props }, ref) => (
    <input
      ref={ref}
      className={`
        ${hasCustomWidth(className) ? '' : 'w-full'} px-3 py-2 bg-bg-input border rounded-md text-body-sm text-text-primary
        placeholder:text-text-muted
        focus:outline-none focus:ring-2 focus:ring-accent-primary/20 focus:border-accent-primary
        transition-colors
        ${error ? 'border-danger' : 'border-border-default'}
        ${disabled ? 'opacity-50 cursor-not-allowed bg-surface-hover' : ''}
        ${readOnly ? 'bg-surface-hover' : ''}
        ${className || ''}
      `}
      aria-invalid={error ? 'true' : 'false'}
      aria-describedby={error ? `${props.id}-error` : undefined}
      disabled={disabled}
      readOnly={readOnly}
      {...props}
    />
  )
);

FormInput.displayName = 'FormInput';

export interface FormSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
}

export const FormSelect = forwardRef<HTMLSelectElement, FormSelectProps>(
  ({ error, className = '', disabled, ...props }, ref) => (
    <select
      ref={ref}
      className={`
        ${hasCustomWidth(className) ? '' : 'w-full'} px-3 py-2 bg-bg-input border rounded-md text-body-sm text-text-primary
        focus:outline-none focus:ring-2 focus:ring-accent-primary/20 focus:border-accent-primary
        transition-colors
        ${error ? 'border-danger' : 'border-border-default'}
        ${disabled ? 'opacity-50 cursor-not-allowed bg-surface-hover' : ''}
        ${className || ''}
      `}
      aria-invalid={error ? 'true' : 'false'}
      disabled={disabled}
      {...props}
    />
  )
);

FormSelect.displayName = 'FormSelect';

export interface FormTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const FormTextarea = forwardRef<HTMLTextAreaElement, FormTextareaProps>(
  ({ error, className = '', disabled, readOnly, ...props }, ref) => (
    <textarea
      ref={ref}
      className={`
        ${hasCustomWidth(className) ? '' : 'w-full'} px-3 py-2 bg-bg-input border rounded-md text-body-sm text-text-primary
        placeholder:text-text-muted
        focus:outline-none focus:ring-2 focus:ring-accent-primary/20 focus:border-accent-primary
        transition-colors resize-y
        ${error ? 'border-danger' : 'border-border-default'}
        ${disabled ? 'opacity-50 cursor-not-allowed bg-surface-hover' : ''}
        ${readOnly ? 'bg-surface-hover' : ''}
        ${className || ''}
      `}
      aria-invalid={error ? 'true' : 'false'}
      disabled={disabled}
      readOnly={readOnly}
      {...props}
    />
  )
);

FormTextarea.displayName = 'FormTextarea';
