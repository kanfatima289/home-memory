"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  label,
  pendingLabel,
  name,
  value,
  variant = "secondary",
  className = "",
}: {
  label: string;
  pendingLabel?: string;
  name?: string;
  value?: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const { pending } = useFormStatus();

  const variantClass =
    variant === "primary"
      ? "bg-foreground text-background hover:bg-[#383838] dark:hover:bg-[#ccc]"
      : "border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800";

  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`h-10 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-60 ${variantClass} ${className}`}
    >
      {pending ? (pendingLabel ?? label) : label}
    </button>
  );
}
