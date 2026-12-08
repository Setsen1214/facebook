"use client";

import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// Multi-line field with a bound label, optional character counter (announced politely
// only near the limit) and an error linked through aria-describedby.
export type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  label: string;
  hideLabel?: boolean;
  error?: string;
  /** Shows "n/max" under the field. */
  counter?: { value: number; max: number };
};

export function Textarea({ label, hideLabel, error, counter, className, ...rest }: TextareaProps) {
  const id = useId();
  const describedBy = [counter && `${id}-count`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const near = counter ? counter.value > counter.max * 0.9 : false;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={cn("text-sm font-medium text-fg", hideLabel && "sr-only")}>
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "min-h-20 w-full rounded-xl border bg-surface p-3.5 text-base text-fg placeholder:text-fg-subtle",
          "transition-[border-color,box-shadow] duration-150 ease-out",
          "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/30",
          error ? "border-danger" : "border-line-strong",
          className,
        )}
        {...rest}
      />
      {counter && (
        <p id={`${id}-count`} aria-live={near ? "polite" : "off"} className={cn("self-end text-sm", counter.value > counter.max ? "text-danger" : "text-fg-muted")}>
          {counter.value}/{counter.max}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
