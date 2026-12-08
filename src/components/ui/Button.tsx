import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "soft" | "ghost" | "danger";
export type ButtonSize = "md" | "sm";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  /** No press scale (for controls where the motion would distract). */
  static?: boolean;
};

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-fg shadow-sm hover:bg-primary-hover",
  secondary: "border border-line-strong/60 bg-surface text-fg hover:bg-surface-2",
  soft: "bg-primary-soft text-primary-soft-fg hover:bg-primary-soft/80",
  ghost: "bg-transparent text-fg hover:bg-surface-2",
  danger: "bg-danger text-danger-fg shadow-sm hover:bg-danger-hover",
};

const SIZES: Record<ButtonSize, string> = {
  md: "px-5 text-[15px]",
  sm: "px-4 text-sm",
};

// Touch target is always at least 44 x 44 px (spec UX rules), even for size "sm".
// Press: scale 0.96 over 150 ms ease-out, never when disabled; no scale with reduced motion.
export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  static: isStatic = false,
  disabled,
  className,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex min-h-11 min-w-11 select-none items-center justify-center gap-2 rounded-full font-semibold",
        "transition-[background-color,color,box-shadow,scale] duration-150 ease-out",
        !isStatic && "enabled:active:scale-[0.96] motion-reduce:enabled:active:scale-100",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
        "disabled:cursor-not-allowed disabled:opacity-50",
        VARIANTS[variant],
        SIZES[size],
        fullWidth && "w-full",
        className,
      )}
      {...rest}
    >
      {loading && (
        <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
      )}
      {children}
    </button>
  );
}
