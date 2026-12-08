import type { Metadata } from "next";
import { PitchDeck } from "@/components/features/pitch/PitchDeck";
import { pitchCopy } from "@/lib/i18n/copy/pitch";

// Public pitch deck: no login (area "other" in the proxy session rules). Full-viewport slides,
// navigation state lives in the URL hash.
export function generateMetadata(): Metadata {
  return {
    title: pitchCopy.meta.title,
    description: pitchCopy.meta.description,
  };
}

export default function PitchPage() {
  return <PitchDeck />;
}
