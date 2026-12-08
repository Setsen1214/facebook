import { PrefsInline } from "@/components/features/prefs/PrefsInline";
import { BrandMark } from "./BrandMark";

/** Top bar of signed-out pages: brand on the left, theme and language on the right. */
export function PublicTopBar() {
  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
      <BrandMark />
      <PrefsInline />
    </header>
  );
}
