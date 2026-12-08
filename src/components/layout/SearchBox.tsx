import { Icon } from "@/components/ui/Icon";
import { prefsCopy } from "@/lib/i18n/copy/prefs";

/** Plain GET form to /search, so it works without JavaScript. */
export function SearchBox() {
  return (
    <form action="/search" role="search" className="relative">
      <label htmlFor="rail-search" className="sr-only">{prefsCopy.searchLabel}</label>
      <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-fg-subtle">
        <Icon name="search" size={18} />
      </span>
      <input
        id="rail-search"
        name="q"
        type="search"
        maxLength={80}
        placeholder={prefsCopy.searchPlaceholder}
        className="min-h-11 w-full rounded-full border border-transparent bg-surface-2 pl-11 pr-4 text-[15px] text-fg placeholder:text-fg-subtle transition-[background-color,border-color,box-shadow] duration-150 ease-out focus-visible:border-primary focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
      />
    </form>
  );
}
