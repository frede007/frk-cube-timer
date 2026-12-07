/**
 * Pārbauda, vai datums ir derīgs un atbilst YYYY-MM-DD formātam.
 * @param {string} date
 * @returns {boolean}
 */
export function isValidDate(date) {
  // Pārbauda formātu: 4 cipari, 2 cipari, 2 cipari, atdalīti ar domuzīmēm
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(date);

  // Ja datumu nevar pārveidot, Date.getTime() atgriež NaN
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  return true;
}