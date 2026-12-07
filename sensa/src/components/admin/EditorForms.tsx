"use client";
import { useActionState } from "react";
import { saveLessonAction, reviewAction } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, FormMessage, Select, TextArea } from "@/components/ui/Field";
import { FORMAT_LABELS, RISK_LABELS } from "@/lib/types";

export interface EditorValues {
  id?: string; title: string; summary: string; collectionId: string | null; format: string; durationMin: number; difficulty: string; accessTier: string;
  isGentle: boolean; partnerVisible: boolean; requiresClinicalReview: boolean; riskCategories: string[]; intendedAudience: string;
  objectives: string[]; precautions: string[]; prerequisites: string[]; takeaways: string[]; body: string; transcript: string;
}

export function LessonEditorForm({ values, collections, area, readOnly }: { values: EditorValues; collections: { id: string; title: string }[]; area: "admin" | "expert"; readOnly?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveLessonAction, undefined);
  return (
    <form action={action} className="grid gap-5">
      <FormMessage error={state?.error} success={state?.success} />
      <input type="hidden" name="area" value={area} />
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <fieldset disabled={readOnly} className="grid gap-5">
        <Field label="Title" name="title" required defaultValue={values.title} />
        <TextArea label="Short description" name="summary" required defaultValue={values.summary} className="[&_textarea]:min-h-20" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Select label="Collection" name="collectionId" defaultValue={values.collectionId ?? ""}><option value="">— None (journal) —</option>{collections.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select>
          <Select label="Format" name="format" defaultValue={values.format}>{Object.entries(FORMAT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
          <Field label="Duration (minutes)" name="durationMin" type="number" min={1} max={240} required defaultValue={values.durationMin} />
          <Select label="Difficulty" name="difficulty" defaultValue={values.difficulty}><option value="gentle">Gentle</option><option value="foundational">Foundational</option><option value="intermediate">Intermediate</option></Select>
          <Select label="Access" name="accessTier" defaultValue={values.accessTier}><option value="free">Free</option><option value="premium">Premium</option></Select>
          <Field label="Intended audience" name="intendedAudience" required defaultValue={values.intendedAudience} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Checkbox name="isGentle" label="Suitable for “something gentle”" defaultChecked={values.isGentle} />
          <Checkbox name="partnerVisible" label="Visible to partners" defaultChecked={values.partnerVisible} />
          <Checkbox name="requiresClinicalReview" label="Health content: requires clinical review" defaultChecked={values.requiresClinicalReview} />
        </div>
        <fieldset>
          <legend className="text-sm font-medium">Risk categories <span className="font-normal text-muted">(any selection makes clinical review mandatory)</span></legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">{Object.entries(RISK_LABELS).map(([k, v]) => <Checkbox key={k} name="riskCategories" value={k} label={v} defaultChecked={values.riskCategories.includes(k)} />)}</div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextArea label="Learning objectives (one per line)" name="objectives" defaultValue={values.objectives.join("\n")} />
          <TextArea label="Precautions (one per line)" name="precautions" defaultValue={values.precautions.join("\n")} />
          <TextArea label="Prerequisites (one per line)" name="prerequisites" defaultValue={values.prerequisites.join("\n")} />
          <TextArea label="Key takeaways (one per line)" name="takeaways" defaultValue={values.takeaways.join("\n")} />
        </div>
        <TextArea label="Body / notes" name="body" defaultValue={values.body} className="[&_textarea]:min-h-56" />
        <TextArea label="Transcript" name="transcript" defaultValue={values.transcript} />
        <Field label="Change note" name="changeNote" hint="What changed in this version? Shown in the version history." />
        <Button type="submit" disabled={pending} className="justify-self-start">{values.id ? "Save new version" : "Create draft"}</Button>
      </fieldset>
    </form>
  );
}

export function ReviewForm({ id, area }: { id: string; area: "admin" | "expert" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(reviewAction, undefined);
  return (
    <form action={action} className="grid gap-4">
      <FormMessage error={state?.error} success={state?.success} />
      <input type="hidden" name="id" value={id} /><input type="hidden" name="area" value={area} />
      <fieldset><legend className="text-sm font-medium">Decision</legend>
        <div className="mt-2 grid gap-2">
          {[["approved", "Approve this version"], ["changes_requested", "Request changes"], ["rejected", "Reject"]].map(([v, l]) => (
            <label key={v} className="flex items-center gap-2 text-sm"><input type="radio" name="decision" value={v} required className="size-4 accent-aubergine" />{l}</label>
          ))}
        </div>
      </fieldset>
      <TextArea label="Notes for the author" name="notes" />
      <Checkbox name="scope" label="I confirm this content is within my professional scope and I have checked its accuracy, safety and references." />
      <Button type="submit" disabled={pending} className="justify-self-start">Record review</Button>
    </form>
  );
}

export const EMPTY_EDITOR: EditorValues = {
  title: "", summary: "", collectionId: null, format: "short_video", durationMin: 5, difficulty: "foundational", accessTier: "premium",
  isGentle: false, partnerVisible: false, requiresClinicalReview: true, riskCategories: [], intendedAudience: "Adult women seeking general education",
  objectives: [], precautions: [], prerequisites: [], takeaways: [], body: "", transcript: "",
};

