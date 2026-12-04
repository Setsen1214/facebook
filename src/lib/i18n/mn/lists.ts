// Shared copy for cursor lists (AC-M2-12, AC-M2-32): infinite scroll, pull-to-refresh,
// end of list, empty and error states.
export const listsCopy = {
  loadingMore: "Цааш ачаалж байна…",
  loadMore: "Цааш үзэх",
  allCaughtUp: "Та бүгдийг үзсэн байна.",
  empty: "Одоогоор юу ч алга.",
  loadError: "Ачаалж чадсангүй.",
  retry: "Дахин оролдох",
  refresh: "Шинэчлэх",
  refreshing: "Шинэчилж байна…",
  pullToRefresh: "Шинэчлэхийн тулд доош татна уу",
  releaseToRefresh: "Шинэчлэхийн тулд суллана уу",
  newItems: "Шинэ зүйл ирлээ",
} as const;
