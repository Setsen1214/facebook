import { cn } from "@/lib/utils";

// Form-level message: errors use role="alert", success uses role="status".
export function FormAlert({ message, tone = "error" }: { message: string | null | undefined; tone?: "error" | "success" }) {
  if (!message) return null;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-lg border-l-4 bg-surface p-3 text-sm text-fg",
        tone === "error" ? "border-danger" : "border-success",
      )}
    >
      {message}
    </p>
  );
}
