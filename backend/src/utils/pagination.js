export function parsePagination(query = {}, defaults = { page: 1, limit: 12, maxLimit: 50 }) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || defaults.page);
  const rawLimit = Number.parseInt(query.limit, 10) || defaults.limit;
  const limit = Math.min(Math.max(1, rawLimit), defaults.maxLimit);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}
