"use client";

import { Modal } from "@/components/ui/Modal";
import { trustCopy as m } from "@/lib/i18n/mn/trust";
import type { TrustLine } from "@/types/market";

// Explanation of a trust score (AC-M3-07): one Mongolian line per part with its points,
// built from the stored breakdown (lib/trust-explain), then the public formula.
type Props = { open: boolean; onClose: () => void; lines: TrustLine[] };

export function TrustDrawer({ open, onClose, lines }: Props) {
  return (
    <Modal open={open} onClose={onClose} title={m.explain}>
      <ul className="flex flex-col gap-2">
        <li className="flex justify-between gap-3 text-gray-900"><span>{m.base}</span></li>
        {lines.map((line) => (
          <li key={line.key} className="flex justify-between gap-3 text-gray-900">
            <span>{line.text}</span>
            <span className="font-semibold tabular-nums">{line.points}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-gray-700">{m.formula}</p>
    </Modal>
  );
}
