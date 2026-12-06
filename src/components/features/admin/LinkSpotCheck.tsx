import { formatDateTime } from "@/lib/i18n/format";
import { teenAdminCopy as m } from "@/lib/i18n/mn/teen-admin";
import type { SpotCheckLink } from "@/types/teen";

// Parent-link spot-check list (AC-M5-07): 10% of each day's new approved links (at least
// one). The review itself is a documented manual step; ids only, no personal data.
export function LinkSpotCheck({ links }: { links: SpotCheckLink[] }) {
  if (links.length === 0) return <p className="text-gray-800">{m.spotEmpty}</p>;
  return (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">{m.spotTitle}</caption>
      <thead>
        <tr className="border-b border-gray-200"><th scope="col" className="p-2">{m.link}</th><th scope="col" className="p-2">{m.approvedAt}</th><th scope="col" className="p-2">{m.attested}</th></tr>
      </thead>
      <tbody>
        {links.map((l) => (
          <tr key={l.id} className="border-b border-gray-100">
            <td className="p-2 font-mono text-xs">{l.id}</td>
            <td className="p-2">{formatDateTime(l.approvedAt)}</td>
            <td className="p-2">{l.birthdateAttested ? m.yes : m.no}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
