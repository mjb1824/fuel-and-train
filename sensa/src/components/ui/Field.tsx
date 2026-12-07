import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

const inputCls =
  "mt-1.5 block w-full rounded-xl border border-line bg-white px-4 py-3 text-base text-ink placeholder:text-muted/70 focus:border-aubergine focus:outline-none focus-visible:outline-3 focus-visible:outline-aubergine aria-[invalid=true]:border-danger";

export function Field({ label, name, hint, error, className, ...props }: ComponentProps<"input"> & { label: string; name: string; hint?: string; error?: string }) {
  const hintId = hint ? `${name}-hint` : undefined;
  const errId = error ? `${name}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={props.id ?? name} className="block text-sm font-medium text-ink">
        {label}
        {props.required ? <span className="sr-only"> (required)</span> : <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <input id={props.id ?? name} name={name} aria-invalid={error ? true : undefined} aria-describedby={[hintId, errId].filter(Boolean).join(" ") || undefined} className={inputCls} {...props} />
      {hint && <p id={hintId} className="mt-1 text-sm text-muted">{hint}</p>}
      {error && <p id={errId} className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}

export function TextArea({ label, name, hint, className, ...props }: ComponentProps<"textarea"> & { label: string; name: string; hint?: string }) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={props.id ?? name} className="block text-sm font-medium text-ink">
        {label}
        {!props.required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <textarea id={props.id ?? name} name={name} aria-describedby={hintId} className={cn(inputCls, "min-h-32")} {...props} />
      {hint && <p id={hintId} className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function Select({ label, name, children, className, ...props }: ComponentProps<"select"> & { label: string; name: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={props.id ?? name} className="block text-sm font-medium text-ink">{label}</label>
      <select id={props.id ?? name} name={name} className={inputCls} {...props}>{children}</select>
    </div>
  );
}

export function Checkbox({ label, name, description, className, ...props }: ComponentProps<"input"> & { label: ReactNode; name: string; description?: string }) {
  const id = props.id ?? `${name}-${typeof props.value === "string" ? props.value : "cb"}`;
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input type="checkbox" id={id} name={name} className="mt-1 size-5 shrink-0 rounded border-line accent-aubergine" {...props} />
      <label htmlFor={id} className="text-sm leading-relaxed">
        <span className="text-ink">{label}</span>
        {description && <span className="block text-muted">{description}</span>}
      </label>
    </div>
  );
}

export function FormMessage({ error, success }: { error?: string | null; success?: string | null }) {
  if (error) return <p role="alert" className="rounded-xl bg-terracotta-soft px-4 py-3 text-sm text-[#6b3324]">{error}</p>;
  if (success) return <p role="status" className="rounded-xl bg-sage-soft px-4 py-3 text-sm text-success">{success}</p>;
  return null;
}
