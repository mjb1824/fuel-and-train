import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getEditorial, lessonHistory, listReviewers } from "@/lib/services/editorial";
import { listCollections } from "@/lib/services/content";
import { allowedActions, requiresClinicalReview, STATUS_LABELS } from "@/lib/governance";
import { workflowAction, addReferenceAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LessonEditorForm, ReviewForm } from "./EditorForms";

const dt = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(d) : "—");

function Op({ id, op, area, label, variant = "secondary" }: { id: string; op: string; area: string; label: string; variant?: "primary" | "secondary" | "danger" }) {
  return (
    <form action={workflowAction}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="op" value={op} /><input type="hidden" name="area" value={area} />
      <Button type="submit" variant={variant}>{label}</Button>
    </form>
  );
}

export async function ContentEditor({ id, area }: { id: string; area: "admin" | "expert" }) {
  const s = await getSession();
  if (!s) notFound();
  const actor = { userId: s.userId, roles: s.roles };
  const item = await getEditorial(actor, id);
  if (!item) notFound();
  const [history, collections, reviewers] = await Promise.all([lessonHistory(id), listCollections(), listReviewers()]);
  const actions = allowedActions(item, s.roles, s.userId);
  const clinical = requiresClinicalReview(item);
  return (
    <div className="grid gap-8">
      <header>
        <div className="flex flex-wrap gap-2">
          <Badge tone={item.status === "published" ? "sage" : item.status === "in_review" ? "plum" : "warn"}>{STATUS_LABELS[item.status]}</Badge>
          <Badge>Working version v{item.currentVersion}</Badge>
          <Badge tone={item.publishedVersion ? "sage" : "neutral"}>{item.publishedVersion ? `Live: v${item.publishedVersion}` : "Not live"}</Badge>
          {clinical ? <Badge tone="warn">Clinical review required</Badge> : <Badge>Non-clinical</Badge>}
          {item.isPlaceholder && <Badge tone="warn">Placeholder content</Badge>}
        </div>
        <h1 className="mt-3 text-4xl text-aubergine">{item.title}</h1>
        <p className="mt-1 text-sm text-muted">/{item.slug} · {item.expertName ?? "Editorial team"} · next review {dt(item.nextReviewAt)}</p>
      </header>

      <section aria-labelledby="wf" className="rounded-[var(--radius-card)] bg-cream p-5">
        <h2 id="wf" className="font-sans text-base font-semibold">Workflow</h2>
        <p className="mt-1 text-sm text-muted">Draft → Expert review → Revision → Approved → Published → Periodic review. Health content can only be approved by a clinical reviewer, for the exact version reviewed; the database enforces this.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {actions.includes("submit_for_review") && <Op id={id} op="submit" area={area} label="Submit for expert review" variant="primary" />}
          {actions.includes("approve_nonclinical") && <Op id={id} op="approve_nonclinical" area={area} label="Approve (non-clinical)" variant="primary" />}
          {actions.includes("publish") && <Op id={id} op="publish" area={area} label={`Publish v${item.currentVersion}`} variant="primary" />}
          {actions.includes("archive") && <Op id={id} op="archive" area={area} label="Archive" variant="danger" />}
          {actions.includes("restore") && <Op id={id} op="restore" area={area} label="Restore as draft" />}
          {actions.length === 0 || (actions.length === 1 && actions[0] === "edit") ? <p className="text-sm text-muted">No workflow actions available to your role at this stage.</p> : null}
        </div>
        {s.roles.some((r) => r === "super_admin" || r === "content_editor") && clinical && item.status !== "archived" && (
          <form action={workflowAction} className="mt-4 flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={id} /><input type="hidden" name="op" value="assign" /><input type="hidden" name="area" value={area} />
            <label className="text-sm">Assigned reviewer{item.openAssignment ? `: ${item.openAssignment.reviewerName}` : " (none)"}
              <select name="reviewerId" className="mt-1 block min-h-11 rounded-xl border border-line bg-white px-3">{reviewers.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
            </label>
            <Button type="submit" variant="secondary">Assign</Button>
          </form>
        )}
      </section>

      {actions.includes("record_review") && (
        <section aria-labelledby="rv" className="rounded-[var(--radius-card)] border-2 border-plum/40 bg-white p-5">
          <h2 id="rv" className="text-2xl text-aubergine">Clinical review of v{item.currentVersion}</h2>
          <div className="mt-4"><ReviewForm id={id} area={area} /></div>
        </section>
      )}

      <section aria-labelledby="ed" className="rounded-[var(--radius-card)] border border-line bg-white p-5">
        <h2 id="ed" className="text-2xl text-aubergine">Content</h2>
        <p className="mt-1 text-sm text-muted">Saving creates a new immutable version and returns it to draft. Any live version stays live until the new one is approved and published.</p>
        <div className="mt-5"><LessonEditorForm values={item} collections={collections} area={area} readOnly={!actions.includes("edit")} /></div>
      </section>

      <section aria-labelledby="refs" className="rounded-[var(--radius-card)] border border-line bg-white p-5">
        <h2 id="refs" className="text-2xl text-aubergine">References</h2>
        <ul className="mt-3 grid gap-1 text-sm">{history.references.length ? history.references.map((r) => <li key={r.id}>v{r.version}: {r.citation} {r.verified ? <Badge tone="sage">verified by reviewer</Badge> : <Badge>unverified</Badge>}</li>) : <li className="text-muted">No references yet. Never invent references.</li>}</ul>
        <form action={addReferenceAction} className="mt-4 grid gap-2 sm:grid-cols-[1fr_16rem_auto] sm:items-end">
          <input type="hidden" name="id" value={id} /><input type="hidden" name="area" value={area} />
          <label className="text-sm">Citation<input name="citation" className="mt-1 block min-h-11 w-full rounded-xl border border-line px-3" /></label>
          <label className="text-sm">URL or DOI link<input name="url" className="mt-1 block min-h-11 w-full rounded-xl border border-line px-3" /></label>
          <Button type="submit" variant="secondary">Add reference</Button>
        </form>
      </section>

      <section aria-labelledby="hist" className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-[var(--radius-card)] border border-line bg-white p-5">
          <h2 id="hist" className="text-2xl text-aubergine">Versions</h2>
          <ol className="mt-3 grid gap-2 text-sm">{history.versions.map((v) => <li key={v.version}><strong>v{v.version}</strong> · {dt(v.created_at)} · {v.author ?? "system"} {v.change_note && <span className="text-muted">— {v.change_note}</span>}</li>)}</ol>
        </div>
        <div className="rounded-[var(--radius-card)] border border-line bg-white p-5">
          <h2 className="text-2xl text-aubergine">Clinical reviews</h2>
          <ol className="mt-3 grid gap-2 text-sm">{history.reviews.length ? history.reviews.map((r, i) => <li key={i}><strong>v{r.version}</strong> · {r.decision.replace("_", " ")} · {r.reviewer} · {dt(r.created_at)}{r.notes && <span className="block text-muted">{r.notes}</span>}</li>) : <li className="text-muted">No reviews yet.</li>}</ol>
        </div>
      </section>
    </div>
  );
}
