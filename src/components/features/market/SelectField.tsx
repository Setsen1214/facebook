import { useId } from "react";

// Labeled native select used by the listing form and filters (44 px target, bound label,
// error announced and linked with aria-describedby).
type Props = {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
};

export function SelectField({ label, name, options, defaultValue = "", placeholder, error, required }: Props) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-1 flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-900">{label}</label>
      <select id={id} name={name} defaultValue={defaultValue} required={required} aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined} className="min-h-11 rounded-lg border border-gray-500 bg-white px-2 text-base">
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <span id={errorId} role="alert" className="text-sm text-red-700">{error}</span>}
    </div>
  );
}
