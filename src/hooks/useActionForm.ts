"use client";

import { useActionState, useEffect, useRef } from "react";
import { authCopy } from "@/lib/i18n/copy/auth";
import type { ApiResult } from "@/types/api";

// Wraps a Server Action (thin adapter returning ApiResult) for a <form action={...}>.
// Field errors come from `error.fields`; other errors become one form-level message.

export type ActionFn<T> = (input: unknown) => Promise<ApiResult<T>>;

export type ActionFormOptions<T> = {
  /** Turns FormData into the action input (for example to nest "consents.*"). */
  toInput?: (form: FormData) => unknown;
  onSuccess?: (data: T, form: FormData | null) => void;
};

type State<T> = { result: ApiResult<T> | null; form: FormData | null };

export function useActionForm<T>(action: ActionFn<T>, options: ActionFormOptions<T> = {}) {
  const { toInput, onSuccess } = options;
  const [state, formAction, pending] = useActionState<State<T>, FormData>(
    async (_prev, form) => ({ result: await action(toInput ? toInput(form) : form), form }),
    { result: null, form: null },
  );
  const success = useRef(onSuccess);
  useEffect(() => {
    success.current = onSuccess;
  });
  useEffect(() => {
    if (state.result?.ok) success.current?.(state.result.data, state.form);
  }, [state]);

  const error = state.result && !state.result.ok ? state.result.error : null;
  const fields = error?.fields ?? {};
  return {
    formAction,
    pending,
    result: state.result,
    /** Values of the last submit, so a failed form keeps what the user typed. */
    lastValue: (name: string) => {
      const v = state.form?.get(name);
      return typeof v === "string" ? v : undefined;
    },
    fieldError: (name: string): string | undefined => fields[name],
    /** Message for errors not tied to one field (rate limit, suspended, internal). */
    formError: error ? fields._form ?? (Object.keys(fields).length ? null : withRetry(error.message, error.retryAfterSec)) : null,
  };
}

function withRetry(message: string, retryAfterSec?: number): string {
  if (!retryAfterSec) return message;
  const minutes = Math.max(1, Math.ceil(retryAfterSec / 60));
  return `${message} ${authCopy.retryIn.replace("{minutes}", String(minutes))}`;
}
