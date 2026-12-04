import type { Page } from "@/types/post";

// Pure state of one cursor list (AC-M2-12, AC-M2-32), used by useInfiniteList. Pages are
// appended without duplicates; a refresh replaces the items but keeps them on screen
// until page 1 arrives; "head" merges a fresh page 1 on top (realtime, pull-to-refresh).

export type ListStatus = "idle" | "loading" | "refreshing" | "error";

export type ListState<T> = {
  items: T[];
  cursor: string | null;
  hasMore: boolean;
  status: ListStatus;
  /** True once the first page arrived (empty state and "all caught up" need it). */
  loaded: boolean;
  error: string | null;
};

export type ListAction<T> =
  | { type: "start"; reset: boolean }
  | { type: "page"; page: Page<T>; reset: boolean }
  | { type: "fail"; message: string }
  | { type: "head"; items: T[] }
  | { type: "patch"; id: string; patch: (item: T) => T }
  | { type: "remove"; id: string }
  | { type: "filter"; keep: (item: T) => boolean }
  | { type: "clear" };

export const emptyList = <T>(): ListState<T> => ({
  items: [], cursor: null, hasMore: true, status: "idle", loaded: false, error: null,
});

function appendUnique<T>(items: T[], more: T[], getId: (item: T) => string): T[] {
  const seen = new Set(items.map(getId));
  return [...items, ...more.filter((item) => !seen.has(getId(item)))];
}

/** Fresh rows replace their old copies; new rows go on top in their page order. */
export function mergeHead<T>(items: T[], fresh: T[], getId: (item: T) => string): T[] {
  const byId = new Map(fresh.map((item) => [getId(item), item]));
  const known = new Set(items.map(getId));
  const added = fresh.filter((item) => !known.has(getId(item)));
  return [...added, ...items.map((item) => byId.get(getId(item)) ?? item)];
}

export function listReducer<T>(getId: (item: T) => string) {
  return (state: ListState<T>, action: ListAction<T>): ListState<T> => {
    switch (action.type) {
      case "start":
        return { ...state, status: action.reset && state.loaded ? "refreshing" : "loading", error: null };
      case "page": {
        const items = action.reset ? action.page.items : appendUnique(state.items, action.page.items, getId);
        const hasMore = action.page.nextCursor !== null;
        return { items, cursor: action.page.nextCursor, hasMore, status: "idle", loaded: true, error: null };
      }
      case "fail":
        return { ...state, status: "error", error: action.message };
      case "head":
        return { ...state, items: mergeHead(state.items, action.items, getId) };
      case "patch":
        return { ...state, items: state.items.map((item) => (getId(item) === action.id ? action.patch(item) : item)) };
      case "remove":
        return { ...state, items: state.items.filter((item) => getId(item) !== action.id) };
      case "filter":
        return { ...state, items: state.items.filter(action.keep) };
      case "clear":
        return emptyList<T>();
    }
  };
}
