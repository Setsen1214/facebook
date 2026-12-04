"use client";

import { useId, useState } from "react";
import { authCopy, authFields } from "@/lib/i18n/mn/auth";

// Day / month / year selects composing a hidden `birthdate` (YYYY-MM-DD) field.
// Grouped in a fieldset so screen readers read "Төрсөн огноо" with each select.

const pad = (n: number) => String(n).padStart(2, "0");
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const selectClass =
  "min-h-11 flex-1 rounded-lg border bg-white px-2 text-base text-gray-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500";

export type BirthdateSelectProps = { name?: string; error?: string; defaultValue?: string };

export function BirthdateSelect({ name = "birthdate", error, defaultValue }: BirthdateSelectProps) {
  const id = useId();
  const [y0, m0, d0] = (defaultValue ?? "").split("-");
  const [day, setDay] = useState(d0 ?? "");
  const [month, setMonth] = useState(m0 ?? "");
  const [year, setYear] = useState(y0 ?? "");
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: thisYear - 1900 + 1 }, (_, i) => thisYear - i);
  const value = day && month && year ? `${year}-${month}-${day}` : "";
  const errorId = `${id}-error`;
  const border = error ? "border-red-700" : "border-gray-500";
  const common = { required: true, "aria-invalid": error ? true : undefined, "aria-describedby": errorId };

  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-sm font-medium text-gray-900">{authFields.birthdate}</legend>
      <input type="hidden" name={name} value={value} />
      <div className="flex gap-2">
        <label className="sr-only" htmlFor={`${id}-y`}>{authFields.year}</label>
        <select id={`${id}-y`} value={year} onChange={(e) => setYear(e.target.value)} className={`${selectClass} ${border}`} {...common}>
          <option value="">{authFields.year}</option>
          {years.map((y) => <option key={y} value={String(y)}>{y}</option>)}
        </select>
        <label className="sr-only" htmlFor={`${id}-m`}>{authFields.month}</label>
        <select id={`${id}-m`} value={month} onChange={(e) => setMonth(e.target.value)} className={`${selectClass} ${border}`} {...common}>
          <option value="">{authFields.month}</option>
          {authCopy.months.map((label, i) => <option key={label} value={pad(i + 1)}>{label}</option>)}
        </select>
        <label className="sr-only" htmlFor={`${id}-d`}>{authFields.day}</label>
        <select id={`${id}-d`} value={day} onChange={(e) => setDay(e.target.value)} className={`${selectClass} ${border}`} {...common}>
          <option value="">{authFields.day}</option>
          {DAYS.map((d) => <option key={d} value={pad(d)}>{d}</option>)}
        </select>
      </div>
      <p id={errorId} aria-live="polite" className="text-sm text-red-700">{error ?? ""}</p>
    </fieldset>
  );
}
