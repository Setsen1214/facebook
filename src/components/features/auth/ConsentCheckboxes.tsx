import Link from "next/link";
import { SIGNUP_CONSENTS, type SignupConsent } from "@/config/consent-versions";
import { consentCopy, consentLabels, consentLinks } from "@/lib/i18n/mn/consents";

// The three signup consents (AC-M1-22). Each is its own checkbox, unchecked by default
// and required; cross-border is never bundled with the others.

export const CONSENT_FIELD: Record<SignupConsent, "terms" | "privacy" | "crossBorder"> = {
  terms: "terms",
  privacy: "privacy",
  cross_border: "crossBorder",
};

export function ConsentCheckboxes({ errors = {} }: { errors?: Partial<Record<SignupConsent, string>> }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium text-gray-900">{consentCopy.legend}</legend>
      {SIGNUP_CONSENTS.map((kind) => {
        const id = `consent-${kind}`;
        const error = errors[kind];
        return (
          <div key={kind} className="flex flex-col gap-1">
            <div className="flex items-start gap-3">
              <input
                id={id}
                type="checkbox"
                name={`consents.${CONSENT_FIELD[kind]}`}
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}-error`}
                className="mt-1 size-5 shrink-0 accent-blue-700"
              />
              <label htmlFor={id} className="text-sm text-gray-900">
                {consentLabels[kind]}{" "}
                <Link href={consentLinks[kind].href} className="text-blue-800 underline" target="_blank">
                  {consentLinks[kind].label}
                </Link>
              </label>
            </div>
            <p id={`${id}-error`} aria-live="polite" className="text-sm text-red-700">{error ?? ""}</p>
          </div>
        );
      })}
    </fieldset>
  );
}
