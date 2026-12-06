"use client";

import type { ReactNode } from "react";
import { usePitchNav } from "@/hooks/usePitchNav";
import { pitchCopy } from "@/lib/i18n/mn/pitch";
import { AudienceSlide } from "./AudienceSlide";
import { BusinessSlide } from "./BusinessSlide";
import { ClosingSlide } from "./ClosingSlide";
import { DeckControls } from "./DeckControls";
import { LawsSlide } from "./LawsSlide";
import { SLIDE_SLUGS, type SlideSlug } from "./nav";
import s from "./pitch.module.css";
import { ProblemSlide } from "./ProblemSlide";
import { SlideFrame } from "./SlideFrame";
import { SolutionSlide } from "./SolutionSlide";
import { SourcesSlide } from "./SourcesSlide";
import { TitleSlide } from "./TitleSlide";

const SLIDES: Record<SlideSlug, { dark?: boolean; node: ReactNode }> = {
  title: { dark: true, node: <TitleSlide /> },
  problem: { node: <ProblemSlide /> },
  solution: { node: <SolutionSlide /> },
  audience: { node: <AudienceSlide /> },
  business: { node: <BusinessSlide /> },
  "laws-support": { node: <LawsSlide kind="support" /> },
  "laws-risk": { node: <LawsSlide kind="risk" /> },
  sources: { node: <SourcesSlide /> },
  closing: { dark: true, node: <ClosingSlide /> },
};

/** Full-viewport pitch deck; one slide rendered at a time so entrances replay. */
export function PitchDeck() {
  const { index, total, go, handlers } = usePitchNav(SLIDE_SLUGS);
  const slug = SLIDE_SLUGS[index] ?? "title";
  const slide = SLIDES[slug];
  const label = pitchCopy.nav.slides[slug];
  return (
    <main id="main" className={s.deck} aria-roledescription="carousel" aria-label={pitchCopy.nav.label} {...handlers}>
      <SlideFrame key={slug} index={index} total={total} label={label} dark={slide.dark}>
        {slide.node}
      </SlideFrame>
      <DeckControls index={index} total={total} dark={Boolean(slide.dark)} onGo={go} />
    </main>
  );
}
