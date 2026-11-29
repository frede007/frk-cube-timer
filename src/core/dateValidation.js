/**
 * Pārbauda, vai datums ir derīgs un atbilst YYYY-MM-DD formātam.
 * @param {string} date
 * @returns {boolean}
 */
export function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  return parsed.toISOString().slice(0, 10) === date;
}