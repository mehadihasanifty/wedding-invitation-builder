"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, Monitor, Redo2, Save, Smartphone, Tablet, Undo2 } from "lucide-react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { getInvitationDraft, createInvitationDraft, updateInvitationDraft, type InvitationDraft } from "@/lib/invitation-api";
import type { TemplateCardData } from "@/lib/templates-api";
import { AdditionalDetailsSection, BrideInformationSection, EventScheduleSection, FamilyInformationSection, GallerySection, GroomInformationSection, MessageSection, MusicSection, VenueSection, WeddingDateTimeSection } from "@/components/builder/builder-sections";
import { emptyInvitationDraft, invitationDraftDataSchema, validateBuilderSection, type BuilderSectionKey, type InvitationDraftData } from "@/components/builder/invitation-schema";
import { TemplateInvitationRenderer } from "@/components/invitations/template-renderer";
import { InvitationExperience } from "@/components/invitations/invitation-experience";
import type { TemplateRenderDefinition } from "@/lib/templates-api";
import { useInvitationHistory } from "@/components/builder/use-invitation-history";
import { LatestSerialSaveQueue } from "@/lib/latest-serial-save-queue";
import { InvitationPublishingPanel } from "@/components/builder/invitation-publishing-panel";

const steps: { key: BuilderSectionKey; title: string; description: string }[] = [
  { key: "bride", title: "Bride information", description: "Names and family details for the bride." },
  { key: "groom", title: "Groom information", description: "Names and family details for the groom." },
  { key: "family", title: "Family information", description: "Add a family hosting note if you would like." },
  { key: "dateTime", title: "Wedding date & time", description: "Set the main celebration date and time." },
  { key: "eventSchedule", title: "Event schedule", description: "Share the events your guests should know about." },
  { key: "venue", title: "Venue & address", description: "Help guests find where you will celebrate." },
  { key: "message", title: "Invitation message", description: "Write a personal welcome for your guests." },
  { key: "gallery", title: "Gallery & media", description: "Upload a cover image and wedding moments." },
  { key: "music", title: "Background music", description: "Add an optional Cloudinary audio track." },
  { key: "additionalDetails", title: "Additional details", description: "Include attire, gifts, lodging, and other notes." },
];
const AUTOSAVE_DELAY_MS = 900;
type SaveStatus = "unsaved" | "saving" | "saved" | "failed";
type BuilderView = "edit" | "preview";
type PreviewViewport = "desktop" | "tablet" | "mobile";

function serializeInvitationData(data: InvitationDraftData) {
  const parsed = invitationDraftDataSchema.safeParse(data);
  return JSON.stringify(parsed.success ? parsed.data : data);
}

function StepFields({ step, form }: { step: BuilderSectionKey; form: ReturnType<typeof useForm<InvitationDraftData>> }) {
  switch (step) {
    case "bride": return <BrideInformationSection form={form} />;
    case "groom": return <GroomInformationSection form={form} />;
    case "family": return <FamilyInformationSection form={form} />;
    case "dateTime": return <WeddingDateTimeSection form={form} />;
    case "eventSchedule": return <EventScheduleSection form={form} />;
    case "venue": return <VenueSection form={form} />;
    case "message": return <MessageSection form={form} />;
    case "gallery": return <GallerySection form={form} />;
    case "music": return <MusicSection form={form} />;
    case "additionalDetails": return <AdditionalDetailsSection form={form} />;
  }
}

export function InvitationBuilder({ template, initialDraftId, initialView = "edit" }: { template: TemplateCardData; initialDraftId?: string; initialView?: BuilderView }) {
  const router = useRouter();
  const [defaultValues] = useState(() => structuredClone(emptyInvitationDraft));
  const form = useForm<InvitationDraftData>({ resolver: zodResolver(invitationDraftDataSchema), defaultValues, mode: "onTouched" });
  const { reset } = form;
  const invitationData = (useWatch({ control: form.control }) ?? emptyInvitationDraft) as InvitationDraftData;
  const invitationSignature = serializeInvitationData(invitationData);
  const { canUndo, canRedo, undo, redo, replaceHistory } = useInvitationHistory(invitationData, useCallback((snapshot) => reset(snapshot, { keepDefaultValues: true }), [reset]));
  const [renderDefinition, setRenderDefinition] = useState<TemplateRenderDefinition>(template.renderDefinition);
  const [renderTitle, setRenderTitle] = useState(template.name);
  const [activeStep, setActiveStep] = useState(0);
  const draftIdRef = useRef<string | undefined>(initialDraftId);
  const [savedDraftId, setSavedDraftId] = useState(initialDraftId);
  const [saveQueue] = useState(() => new LatestSerialSaveQueue());
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(initialDraftId ? "saved" : "unsaved");
  const [persistedSignature, setPersistedSignature] = useState(serializeInvitationData(emptyInvitationDraft));
  const [persistedStep, setPersistedStep] = useState(0);
  const [hasSavedDraft, setHasSavedDraft] = useState(Boolean(initialDraftId));
  const [saveError, setSaveError] = useState("");
  const [navigationNotice, setNavigationNotice] = useState("");
  const [validationError, setValidationError] = useState("");
  const [completed, setCompleted] = useState<Set<BuilderSectionKey>>(() => new Set());
  const [draftLoad, setDraftLoad] = useState<{ id: string; error?: string }>();
  const [publicationState, setPublicationState] = useState<{ status: "draft" | "published"; publicSlug?: string; rsvpEnabled: boolean; moderationStatus: "active" | "restricted"; moderationReason?: string | null }>({ status: "draft", rsvpEnabled: false, moderationStatus: "active" });
  const [publicationSaving, setPublicationSaving] = useState(false);
  const [builderView, setBuilderView] = useState<BuilderView>(initialView);
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>("desktop");
  const currentStep = steps[activeStep];

  useEffect(() => {
    if (!initialDraftId) return;
    const controller = new AbortController();
    void getInvitationDraft(initialDraftId, controller.signal).then((draft) => {
      if (draft.templateId !== template.id) {
        setDraftLoad({ id: initialDraftId, error: "This draft belongs to a different template." });
        return;
      }
      draftIdRef.current = draft.id;
      setSavedDraftId(draft.id);
      reset(draft.data);
      replaceHistory(draft.data);
      setPersistedSignature(serializeInvitationData(draft.data));
      setPersistedStep(draft.currentStep);
      setHasSavedDraft(true);
      setPublicationState({ status: draft.status, publicSlug: draft.publicSlug, rsvpEnabled: draft.rsvpEnabled, moderationStatus: draft.moderationStatus, moderationReason: draft.moderationReason });
      if (draft.templateSnapshot) {
        setRenderDefinition(draft.templateSnapshot.renderDefinition);
        setRenderTitle(draft.templateSnapshot.templateName);
      }
      setActiveStep(Math.max(0, Math.min(draft.currentStep, steps.length - 1)));
      setDraftLoad({ id: initialDraftId });
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setDraftLoad({ id: initialDraftId, error: cause instanceof Error ? cause.message : "This draft could not be loaded." });
    });
    return () => controller.abort();
  }, [initialDraftId, template.id, reset, replaceHistory]);

  const draftIsLoading = Boolean(initialDraftId && draftLoad?.id !== initialDraftId);
  const draftLoadError = initialDraftId && draftLoad?.id === initialDraftId ? draftLoad.error : undefined;

  function goToStep(index: number) {
    setActiveStep(Math.max(0, Math.min(index, steps.length - 1)));
    setValidationError("");
  }

  function nextStep() {
    const issues = validateBuilderSection(currentStep.key, form.getValues());
    form.clearErrors(currentStep.key);
    if (issues.length > 0) {
      for (const issue of issues) form.setError(issue.path as FieldPath<InvitationDraftData>, { type: "manual", message: issue.message });
      return;
    }
    setCompleted((previous) => new Set(previous).add(currentStep.key));
    goToStep(activeStep + 1);
  }

  const enqueueSave = useCallback((data: InvitationDraftData, currentStep: number) => {
    const snapshot = structuredClone(data);
    setSaveStatus("saving");
    setSaveError("");
    return saveQueue.enqueue(async (): Promise<InvitationDraft | null> => {
      setSaveStatus("saving");
      setSaveError("");
      try {
        const existingDraftId = draftIdRef.current;
        const saved = existingDraftId
          ? await updateInvitationDraft(existingDraftId, { data: snapshot, currentStep })
          : await createInvitationDraft({ templateId: template.id, data: snapshot, currentStep });
        draftIdRef.current = saved.id;
        setSavedDraftId(saved.id);
        setPersistedSignature(serializeInvitationData(saved.data));
        setPersistedStep(saved.currentStep);
        setHasSavedDraft(true);
        setPublicationState({ status: saved.status, publicSlug: saved.publicSlug, rsvpEnabled: saved.rsvpEnabled, moderationStatus: saved.moderationStatus, moderationReason: saved.moderationReason });
        if (saved.templateSnapshot) {
          setRenderDefinition(saved.templateSnapshot.renderDefinition);
          setRenderTitle(saved.templateSnapshot.templateName);
        }
        if (!existingDraftId) {
          const query = new URLSearchParams({ templateId: template.id, draftId: saved.id });
          router.replace(`/builder/new?${query.toString()}`, { scroll: false });
        }
        setSaveStatus("saved");
        return saved;
      } catch (cause) {
        setSaveStatus("failed");
        setSaveError(cause instanceof Error ? cause.message : "Your draft could not be saved. Please try again.");
        return null;
      }
    }).then((saved) => saved ?? null);
  }, [router, saveQueue, template.id]);

  useEffect(() => {
    if (draftIsLoading || draftLoadError || (invitationSignature === persistedSignature && activeStep === persistedStep)) return;
    autosaveTimerRef.current = setTimeout(() => { void enqueueSave(JSON.parse(invitationSignature) as InvitationDraftData, activeStep); }, AUTOSAVE_DELAY_MS);
    return () => { if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current); };
  }, [activeStep, draftIsLoading, draftLoadError, enqueueSave, invitationSignature, persistedSignature, persistedStep]);

  useEffect(() => () => { if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current); }, []);

  useEffect(() => {
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      if (saveStatus !== "saving" && JSON.stringify(form.getValues()) === persistedSignature && activeStep === persistedStep) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [activeStep, form, persistedSignature, persistedStep, saveStatus]);

  function handleDraftValidationFailure() {
    const firstInvalidStep = steps.findIndex((step) => Boolean(form.formState.errors[step.key]));
    if (firstInvalidStep >= 0) setActiveStep(firstInvalidStep);
    setValidationError("Please fix the highlighted field values before saving your draft.");
  }

  function saveCurrentDraft() {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    setValidationError("");
    void form.handleSubmit((data) => enqueueSave(data, activeStep), handleDraftValidationFailure)();
  }

  async function prepareInvitationForPublishing() {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    setPublicationSaving(true);
    try {
      const saved = await enqueueSave(form.getValues(), activeStep);
      return Boolean(saved);
    } finally {
      setPublicationSaving(false);
    }
  }
  const progress = Math.round(((activeStep + 1) / steps.length) * 100);

  const hasUnsavedChanges = invitationSignature !== persistedSignature || activeStep !== persistedStep;
  const saveStatusText = saveStatus === "failed" ? "Save failed" : saveStatus === "saving" ? (hasUnsavedChanges ? "Saving latest changes…" : "Saving changes…") : hasUnsavedChanges ? "Unsaved changes" : hasSavedDraft ? "All changes saved" : "Ready to edit";
  const previewSizeClass = previewViewport === "mobile" ? "max-w-[360px]" : previewViewport === "tablet" ? "max-w-[720px]" : "max-w-full";

  function guardTemplateNavigation(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!hasUnsavedChanges && saveStatus !== "saving" && saveStatus !== "failed") return;
    event.preventDefault();
    setNavigationNotice(saveStatus === "failed" ? "Your latest changes could not be saved. Retry the save before leaving." : "Your changes are still being saved. Please wait until the save status is complete before leaving.");
  }

  return <main className="min-h-screen bg-[linear-gradient(180deg,var(--brand-ivory),var(--brand-parchment))] text-foreground">
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-3 px-page py-3">
        <div className="min-w-0"><Link href={`/templates/${encodeURIComponent(template.slug)}`} onClick={guardTemplateNavigation} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:underline"><ArrowLeft aria-hidden="true" className="size-3.5" /> Template preview</Link><p className="mt-1 truncate text-sm font-medium">Starting with {template.name}</p></div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <p role="status" aria-live="polite" className={`mr-1 text-xs ${saveStatus === "failed" ? "text-destructive" : "text-muted-foreground"}`}>{saveStatusText}</p>
          <button type="button" onClick={undo} disabled={!canUndo || draftIsLoading} aria-label="Undo last change" className="grid size-10 place-items-center rounded-full border border-border bg-card transition hover:bg-secondary disabled:opacity-40"><Undo2 aria-hidden="true" className="size-4" /></button>
          <button type="button" onClick={redo} disabled={!canRedo || draftIsLoading} aria-label="Redo last change" className="grid size-10 place-items-center rounded-full border border-border bg-card transition hover:bg-secondary disabled:opacity-40"><Redo2 aria-hidden="true" className="size-4" /></button>
          {saveStatus === "failed" && <button type="button" onClick={() => void enqueueSave(form.getValues(), activeStep)} className="h-10 rounded-full border border-destructive/30 px-4 text-xs font-medium text-destructive hover:bg-destructive/5">Retry</button>}
          <button type="button" onClick={() => void saveCurrentDraft()} disabled={draftIsLoading || Boolean(draftLoadError) || publicationSaving} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:brightness-110 disabled:cursor-wait disabled:opacity-55 sm:px-5"><Save aria-hidden="true" className="size-4" />{saveStatus === "saving" || publicationSaving ? "Saving…" : "Save now"}</button>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-[90rem] px-page py-7 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs tracking-[0.18em] text-brand-botanical">INVITATION BUILDER</p><h1 className="mt-2 text-3xl sm:text-4xl">Bring your celebration together.</h1></div>{builderView === "edit" && <span className="shrink-0 text-sm font-medium text-muted-foreground">{activeStep + 1} <span className="font-normal">of {steps.length}</span></span>}</div>
      {builderView === "edit" && <div className="mb-6 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Builder progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><div className="h-full rounded-full bg-brand-rose-gold transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${progress}%` }} /></div>}
      <div role="tablist" aria-label="Builder mode" className="mb-7 inline-flex rounded-full border border-border bg-card p-1"><button type="button" role="tab" aria-selected={builderView === "edit"} onClick={() => setBuilderView("edit")} className={`rounded-full px-5 py-2.5 text-sm transition ${builderView === "edit" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>Edit invitation</button><button type="button" role="tab" aria-selected={builderView === "preview"} onClick={() => setBuilderView("preview")} className={`rounded-full px-5 py-2.5 text-sm transition ${builderView === "preview" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>Preview invitation</button></div>
      {draftIsLoading && <div role="status" className="mb-5 rounded-2xl bg-secondary/70 p-4 text-sm text-muted-foreground">Loading your saved draft…</div>}
      {draftLoadError && <div role="alert" className="mb-5 rounded-2xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">{draftLoadError}<p className="mt-2"><Link href={`/templates/${encodeURIComponent(template.slug)}`} className="underline">Return to template preview</Link></p></div>}
      {navigationNotice && <p role="status" className="mb-5 rounded-2xl bg-secondary/80 px-4 py-3 text-sm text-muted-foreground">{navigationNotice}</p>}
      {saveError && <p role="alert" className="mb-5 rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">{saveError}</p>}
      {validationError && <p role="alert" className="mb-5 rounded-2xl bg-destructive/5 px-4 py-3 text-sm text-destructive">{validationError}</p>}
      {builderView === "edit" && <>
        <div className="mb-6 overflow-x-auto rounded-2xl border border-border bg-card/85 p-2 lg:hidden"><nav aria-label="Builder sections" className="flex min-w-max gap-1">{steps.map((step, index) => <button key={step.key} type="button" aria-current={index === activeStep ? "step" : undefined} onClick={() => goToStep(index)} className={`flex h-10 items-center gap-2 rounded-xl px-3 text-xs transition ${index === activeStep ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}><span className="grid size-5 place-items-center rounded-full border border-current text-[0.6rem]">{completed.has(step.key) ? <Check aria-hidden="true" className="size-3" /> : index + 1}</span>{step.title}</button>)}</nav></div>
        <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)] xl:gap-8">
          <aside className="hidden rounded-3xl border border-border bg-card/85 p-3 shadow-soft lg:block"><p className="px-3 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Your invitation</p><nav aria-label="Builder sections" className="space-y-1">{steps.map((step, index) => <button key={step.key} type="button" aria-current={index === activeStep ? "step" : undefined} onClick={() => goToStep(index)} className={`flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition ${index === activeStep ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"}`}><span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-current text-xs">{completed.has(step.key) ? <Check aria-hidden="true" className="size-3.5" /> : index + 1}</span><span><span className="block text-sm font-medium">{step.title}</span><span className={`mt-1 block text-xs leading-4 ${index === activeStep ? "text-primary-foreground/75" : "text-muted-foreground"}`}>{step.description}</span></span></button>)}</nav></aside>
          <section className="min-w-0 rounded-[1.8rem] border border-border bg-card/90 p-5 shadow-soft sm:p-8 lg:p-10" aria-labelledby="builder-step-title"><div className="mb-7 flex flex-col justify-between gap-4 border-b border-border/80 pb-6 sm:flex-row sm:items-start"><div><p className="text-xs tracking-[0.16em] text-brand-botanical">STEP {String(activeStep + 1).padStart(2, "0")}</p><h2 id="builder-step-title" className="mt-2 font-heading text-3xl sm:text-4xl">{currentStep.title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{currentStep.description}</p></div><span className="w-fit rounded-full border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground">{template.name}</span></div>
            <form onSubmit={(event) => event.preventDefault()}><fieldset disabled={draftIsLoading || Boolean(draftLoadError) || publicationSaving} className="min-w-0 space-y-6 disabled:opacity-70"><StepFields step={currentStep.key} form={form} /></fieldset><div className="mt-9 flex flex-col-reverse justify-between gap-3 border-t border-border/80 pt-6 sm:flex-row"><button type="button" onClick={() => goToStep(activeStep - 1)} disabled={activeStep === 0 || draftIsLoading || publicationSaving} className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-45"><ArrowLeft aria-hidden="true" className="size-4" /> Previous</button>{activeStep < steps.length - 1 ? <button type="button" onClick={nextStep} disabled={draftIsLoading || Boolean(draftLoadError) || publicationSaving} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition hover:brightness-110 disabled:opacity-55">Next step <ArrowRight aria-hidden="true" className="size-4" /></button> : <button type="button" onClick={() => void saveCurrentDraft()} disabled={draftIsLoading || Boolean(draftLoadError) || publicationSaving} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition hover:brightness-110 disabled:opacity-55"><Save aria-hidden="true" className="size-4" /> Save now</button>}</div></form>
          </section>
        </div>
      </>}
      <section className={builderView === "edit" ? "mt-10" : "mt-2"} aria-labelledby="live-invitation-preview-title"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs tracking-[0.18em] text-brand-botanical">LIVE PREVIEW</p><h2 id="live-invitation-preview-title" className="mt-2 font-heading text-3xl">Your invitation as it takes shape</h2></div><p className="text-xs text-muted-foreground">Template version {renderDefinition.definitionVersion}</p></div>
        <div className="mb-4 flex flex-wrap gap-1 rounded-full border border-border bg-card p-1" role="group" aria-label="Preview device size">{(["desktop", "tablet", "mobile"] as const).map((viewport) => { const Icon = viewport === "desktop" ? Monitor : viewport === "tablet" ? Tablet : Smartphone; return <button key={viewport} type="button" aria-pressed={previewViewport === viewport} onClick={() => setPreviewViewport(viewport)} className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm capitalize transition ${previewViewport === viewport ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}><Icon aria-hidden="true" className="size-4" />{viewport}</button>; })}</div>
        <div className="max-h-[70vh] overflow-y-auto rounded-[2rem] border border-border/70 bg-secondary/40 p-3 sm:p-6"><div className={`mx-auto transition-[max-width] duration-300 motion-reduce:transition-none ${previewSizeClass}`}><InvitationExperience title={renderTitle}><TemplateInvitationRenderer definition={renderDefinition} data={invitationData} title={renderTitle} artworkUrl={template.previewImageUrl} mode={previewViewport === "mobile" ? "mobile" : "screen"} showEmptyStates /></InvitationExperience></div></div>
      </section>
      <InvitationPublishingPanel invitationId={savedDraftId} title={renderTitle} state={publicationState} onStateChange={setPublicationState} onBeforePublish={prepareInvitationForPublishing} />
    </div>
  </main>;
}
