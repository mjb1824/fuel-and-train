"use client";
import { useActionState, useOptimistic, useTransition } from "react";
import { setSavedAction, recordProgressAction, reportContentAction } from "@/app/actions/member";
import type { FormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/Button";
import { FormMessage, Select, TextArea } from "@/components/ui/Field";

export function SaveButton({ lessonId, saved }: { lessonId: string; saved: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [, start] = useTransition();
  return (
    <Button type="button" variant="secondary" aria-pressed={optimistic}
      onClick={() => start(async () => { setOptimistic(!optimistic); await setSavedAction(lessonId, !optimistic); })}>
      <span aria-hidden="true">{optimistic ? "★" : "☆"}</span> {optimistic ? "Saved" : "Save to my library"}
    </Button>
  );
}

export function MarkViewedButton({ slug, viewed }: { slug: string; viewed: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(viewed);
  const [, start] = useTransition();
  return (
    <Button type="button" variant="secondary" disabled={optimistic}
      onClick={() => start(async () => { setOptimistic(true); await recordProgressAction(slug, 0, 0, true); })}>
      {optimistic ? "✓ Viewed" : "Mark as viewed"}
    </Button>
  );
}

export function ReportConcern({ lessonId }: { lessonId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(reportContentAction, undefined);
  return (
    <details className="rounded-2xl border border-line bg-white p-4">
      <summary className="text-sm font-medium text-ink">Report a concern about this content</summary>
      {state?.success ? <div className="mt-3"><FormMessage success={state.success} /></div> : (
        <form action={action} className="mt-4 grid gap-4">
          <FormMessage error={state?.error} />
          <input type="hidden" name="lessonId" value={lessonId} />
          <Select label="What is the concern?" name="reason" defaultValue="inaccurate">
            <option value="inaccurate">It may be inaccurate</option>
            <option value="outdated">It may be outdated</option>
            <option value="unsafe">It may be unsafe</option>
            <option value="accessibility">Accessibility problem</option>
            <option value="other">Something else</option>
          </Select>
          <TextArea label="Details" name="details" hint="Please do not include personal health details." maxLength={3000} />
          <Button type="submit" disabled={pending}>Send report</Button>
        </form>
      )}
    </details>
  );
}
