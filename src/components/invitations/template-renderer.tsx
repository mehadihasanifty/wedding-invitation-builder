"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { emptyInvitationDraft, type InvitationRenderData } from "@/components/builder/invitation-schema";
import type { InvitationSectionKey, TemplateRenderDefinition } from "@/lib/templates-api";
import {
  AdditionalDetailsSection, CoverSection, FamilySection, GallerySection, MessageSection, MusicSection,
  ScheduleSection, VenueSection, sectionTitles, type InvitationSectionProps,
} from "@/components/invitations/invitation-sections";

type SectionRenderer = (props: InvitationSectionProps) => React.JSX.Element | null;
interface RegisteredRenderer { layoutClass: string; sections: Record<InvitationSectionKey, SectionRenderer> }

const sharedSections: Record<InvitationSectionKey, SectionRenderer> = {
  cover: CoverSection, family: FamilySection, eventSchedule: ScheduleSection, venue: VenueSection,
  message: MessageSection, gallery: GallerySection, music: MusicSection, additionalDetails: AdditionalDetailsSection,
};

/** Renderer keys are versioned and immutable; new visual implementations get a new key. */
export const templateRendererRegistry: Readonly<Record<TemplateRenderDefinition["rendererKey"], RegisteredRenderer>> = {
  "classic-editorial-v1": { layoutClass: "max-w-3xl", sections: sharedSections },
  "botanical-story-v1": { layoutClass: "max-w-3xl rounded-[2.5rem]", sections: sharedSections },
  "modern-minimal-v1": { layoutClass: "max-w-4xl", sections: sharedSections },
};

export interface TemplateRenderOverrides {
  colors?: Partial<TemplateRenderDefinition["theme"]["colors"]>;
  typography?: Partial<TemplateRenderDefinition["theme"]["typography"]>;
  sections?: Partial<Record<InvitationSectionKey, { visible?: boolean; order?: number }>>;
}

interface TemplateInvitationRendererProps {
  definition: TemplateRenderDefinition;
  data?: InvitationRenderData;
  title: string;
  artworkUrl?: string;
  mode?: "screen" | "mobile";
  overrides?: TemplateRenderOverrides;
  showEmptyStates?: boolean;
}

export function TemplateInvitationRenderer({ definition, data = emptyInvitationDraft, title, artworkUrl, mode = "screen", overrides, showEmptyStates = false }: TemplateInvitationRendererProps) {
  const reduceMotion = useReducedMotion();
  const registered = templateRendererRegistry[definition.rendererKey];
  const colors = { ...definition.theme.colors, ...overrides?.colors };
  const typography = { ...definition.theme.typography, ...overrides?.typography };
  const sections = definition.sections.map((section) => ({
    ...section,
    ...overrides?.sections?.[section.key],
  })).filter((section) => section.visible).sort((left, right) => left.order - right.order);
  const style: CSSProperties & Record<`--${string}`, string> = {
    backgroundColor: colors.background,
    color: colors.text,
    fontFamily: `"${typography.bodyFont}", Georgia, serif`,
    "--invitation-accent": colors.accent,
  };
  const frame = `${registered.layoutClass} mx-auto overflow-hidden shadow-[0_28px_90px_rgba(49,38,33,0.16)]`;
  const fallbackArtworkUrl = data.gallery.coverImage?.url || artworkUrl;
  return <article aria-label={`${title} invitation preview`} data-template-renderer={definition.rendererKey} data-template-version={definition.definitionVersion} className={`${frame} ${mode === "mobile" ? "rounded-[2rem]" : "rounded-[1.5rem]"}`} style={style}>
    <header className="sr-only"><h2>{title}</h2></header>
    {definition.theme.ornament !== "none" && <div aria-hidden="true" className="flex items-center justify-center gap-3 py-4 text-xs uppercase tracking-[0.3em]" style={{ color: colors.accent }}><span className="h-px w-8" style={{ backgroundColor: colors.accent }} />{definition.theme.ornament === "floral" ? "❧" : "✦"}<span className="h-px w-8" style={{ backgroundColor: colors.accent }} /></div>}
    {sections.length > 1 && <nav aria-label="Invitation sections" className="overflow-x-auto border-y px-4 py-3" style={{ borderColor: `${colors.accent}25` }}><ul className="mx-auto flex w-max items-center gap-5 text-xs"><li><a href="#invitation-content" className="whitespace-nowrap underline-offset-4 hover:underline" style={{ color: colors.accent }}>Top</a></li>{sections.filter(({ key }) => key !== "cover").map(({ key }) => <li key={key}><a href={`#${key}`} className="whitespace-nowrap underline-offset-4 hover:underline" style={{ color: colors.accent }}>{sectionTitles[key]}</a></li>)}</ul></nav>}
    <div style={{ fontFamily: `"${typography.headingFont}", Georgia, serif` }}>
      {sections.map((section) => {
        const Section = registered.sections[section.key];
        return <motion.div key={section.key} initial={false} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: reduceMotion === false ? 0.48 : 0, ease: "easeOut" }} style={{ opacity: 1, y: reduceMotion === false ? 10 : 0 }}><Section data={data} title={sectionTitles[section.key]} accent={colors.accent} showEmptyState={showEmptyStates} {...(section.key === "cover" && artworkUrl ? { artworkUrl } : {})} /></motion.div>;
      })}
    </div>
    {fallbackArtworkUrl && !sections.some(({ key }) => key === "cover") && <Image src={fallbackArtworkUrl} alt={`${title} invitation cover`} width={800} height={1000} sizes="(max-width: 768px) 100vw, 800px" className="h-auto w-full object-cover" />}
  </article>;
}
