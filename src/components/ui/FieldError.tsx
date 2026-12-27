import { cn } from "@/lib/cn";

/** What is wrong with a group of fields, said under it. Nothing to say draws nothing. */
export function FieldError({ message, className }: { message?: string; className?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className={cn("text-danger text-small font-bold", className)}>
      {message}
    </p>
  );
}
