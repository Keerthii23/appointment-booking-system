/**
 * Keep paginated dashboard requests inside the current result range.
 * A status change or cancellation can shrink the result set while the user is
 * viewing a later page.
 */
export const getValidPage = (requestedPage, totalPages) => {
  const safeTotalPages = Number.isSafeInteger(totalPages) && totalPages > 0 ? totalPages : 0;
  const safeRequestedPage = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? requestedPage
    : 1;

  if (safeTotalPages === 0) return 1;
  return Math.min(safeRequestedPage, safeTotalPages);
};
