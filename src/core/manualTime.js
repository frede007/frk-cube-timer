/**
 * Pārveido manuāli ievadītu laiku milisekundēs.
 * Atgriež null, ja ievadītais laiks nav derīgs.
 * @param {string} input
 * @returns {number | null}
 */
export function parseManualTime(input) {
  const text = input.trim();

  if (!text) return null;

  let minutes = 0;
  let seconds = 0;
  let hundredths = 0;

  if (/^\d+$/.test(text)) {
    // Laiks bez pieturzīmēm, piemēram, 23445 → 2:34.45
    const padded = text.padStart(3, '0');

    hundredths = Number(padded.slice(-2));
    const wholePart = padded.slice(0, -2);

    if (padded.length > 4) {
      minutes = Number(wholePart.slice(0, -2));
      seconds = Number(wholePart.slice(-2));

      if (seconds >= 60) return null;
    } else {
      seconds = Number(wholePart);
    }
  } else {
    // Laiks ar pieturzīmēm, piemēram, 13.34 vai 1:34.45
    const match = text.match(/^(?:(\d+):(\d{1,2})|(\d+))(?:\.(\d+))?$/);

    if (!match) return null;

    minutes = Number(match[1] ?? 0);
    seconds = Number(match[2] ?? match[3]);

    if (match[1] !== undefined && seconds >= 60) {
      return null;
    }

    hundredths = Number((match[4] ?? '').slice(0, 2).padEnd(2, '0'));
  }

  const timeMs = (minutes * 60 + seconds) * 1000 + hundredths * 10;

  return Number.isSafeInteger(timeMs) && timeMs > 0 ? timeMs : null;
}

//TODO: add testing for this function