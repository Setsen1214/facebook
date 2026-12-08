"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { authFields } from "@/lib/i18n/copy/auth";
import { cn } from "@/lib/utils";
import { StrengthMeter } from "./StrengthMeter";

export type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type"> & {
  label: string;
  error?: string;
  hint?: string;
  id?: string;
  /** Show the strength meter under the field (new passwords only). */
  showStrength?: boolean;
  /** Start with the password visible (tests and previews). */
  defaultVisible?: boolean;
};

// Password field with a show/hide toggle (AC-M1-05). The toggle is a real <button>,
// so Enter and Space work; its accessible name says what it will do and aria-pressed
// tells the current state.
export function PasswordInput(props: PasswordInputProps) {
  const { label, error, hint, id, showStrength, defaultVisible = false, className, required, onChange, ...rest } = props;
  const autoId = useId();
  const inputId = id ?? autoId;
  const [visible, setVisible] = useState(defaultVisible);
  const [value, setValue] = useState(typeof rest.defaultValue === "string" ? rest.defaultValue : "");
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const meterId = `${inputId}-strength`;
  const describedBy = [hint && hintId, error && errorId, showStrength && meterId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-sm font-medium text-fg">
        {label}
        {required && <span aria-hidden="true" className="text-danger"> *</span>}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            setValue(e.target.value);
            onChange?.(e);
          }}
          className={cn(
            "min-h-11 w-full rounded-xl border bg-surface py-2 pl-3.5 pr-14 text-base text-fg",
            "transition-[border-color,box-shadow] duration-150 ease-out",
            "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/30",
            error ? "border-danger" : "border-line-strong",
            className,
          )}
          {...rest}
        />
        <button
          type="button"
          aria-controls={inputId}
          aria-pressed={visible}
          aria-label={visible ? authFields.hidePassword : authFields.showPassword}
          onClick={() => setVisible((v) => !v)}
          className={cn(
            "absolute inset-y-0 right-0 flex min-h-11 min-w-11 items-center justify-center rounded-r-xl",
            "text-sm font-medium text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
          )}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>
      {hint && <p id={hintId} className="text-sm text-fg-muted">{hint}</p>}
      {showStrength && <StrengthMeter id={meterId} password={value} />}
      <p id={errorId} aria-live="polite" className="text-sm text-danger">
        {error ?? ""}
      </p>
    </div>
  );
}
