"use client";

import type { ReactNode } from "react";
import { usePitchNav } from "@/hooks/usePitchNav";
import { pitchCopy } from "@/lib/i18n/copy/pitch";
import { AudienceSlide } from "./AudienceSlide";
import { Battlefield, type Side } from "./Battlefield";
import { BusinessSlide } from "./BusinessSlide";
import { ChampionSlide } from "./ChampionSlide";
import { ClosingSlide } from "./ClosingSlide";
import { DeckControls } from "./DeckControls";
import { DramasSlide } from "./DramasSlide";
import { LawsSlide } from "./LawsSlide";
import { LeadersSlide } from "./LeadersSlide";
import { SLIDE_SLUGS, type SlideSlug } from "./nav";
import s from "./pitch.module.css";
import { ProblemSlide } from "./ProblemSlide";
import { SlideFrame } from "./SlideFrame";
import { SolutionSlide } from "./SolutionSlide";
import { SourcesSlide } from "./SourcesSlide";
import { TitleSlide } from "./TitleSlide";

// Which side of the battle holds the sky on each slide.
const SLIDES: Record<SlideSlug, { side: Side; node: ReactNode }> = {
  title: { side: "clash", node: <TitleSlide /> },
  problem: { side: "hell", node: <ProblemSlide /> },
  dramas: { side: "hell", node: <DramasSlide /> },
  champion: { side: "heaven", node: <ChampionSlide /> },
  solution: { side: "heaven", node: <SolutionSlide /> },
  audience: { side: "heaven", node: <AudienceSlide /> },
  business: { side: "clash", node: <BusinessSlide /> },
  leaders: { side: "clash", node: <LeadersSlide /> },
  "laws-support": { side: "heaven", node: <LawsSlide kind="support" /> },
  "laws-risk": { side: "hell", node: <LawsSlide kind="risk" /> },
  sources: { side: "clash", node: <SourcesSlide /> },
  closing: { side: "heaven", node: <ClosingSlide /> },
};

/** Full-viewport pitch deck; one slide rendered at a time so entrances replay. */
export function PitchDeck() {
  const { index, total, go, handlers } = usePitchNav(SLIDE_SLUGS);
  const slug = SLIDE_SLUGS[index] ?? "title";
  const slide = SLIDES[slug];
  const label = pitchCopy.nav.slides[slug];
  return (
    <main id="main" className={s.deck} aria-roledescription="carousel" aria-label={pitchCopy.nav.label} {...handlers}>
      <Battlefield side={slide.side} />
      <SlideFrame key={slug} index={index} total={total} label={label}>
        {slide.node}
      </SlideFrame>
      <DeckControls index={index} total={total} onGo={go} />
    </main>
  );
}
