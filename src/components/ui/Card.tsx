import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CardProps = HTMLAttributes<HTMLElement> & {
  title?: string;
  footer?: ReactNode;
};

export function Card({ title, footer, className, children, ...rest }: CardProps) {
  return (
    <section className={cn("rounded-xl border border-gray-200 bg-white p-4 shadow-sm", className)} {...rest}>
      {title && <h2 className="mb-2 text-lg font-semibold text-gray-900">{title}</h2>}
      <div className="text-gray-900">{children}</div>
      {footer && <div className="mt-3 border-t border-gray-200 pt-3">{footer}</div>}
    </section>
  );
}
