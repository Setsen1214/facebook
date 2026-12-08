import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CardProps = HTMLAttributes<HTMLElement> & {
  title?: string;
  footer?: ReactNode;
};

export function Card({ title, footer, className, children, ...rest }: CardProps) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface p-5", className)} {...rest}>
      {title && <h2 className="mb-3 text-base font-semibold tracking-tight text-fg">{title}</h2>}
      <div className="text-fg">{children}</div>
      {footer && <div className="mt-4 border-t border-line pt-4">{footer}</div>}
    </section>
  );
}
