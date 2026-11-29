// Taimera kontrolieris: savieno stāvokļu automātu (core) ar pārlūku (laiks, taustiņi).
import { transition } from '../../core/timerMachine.js';
import { calcPenalty } from '../../core/solve.js';

/** @typedef {import('../../core/timerMachine.js').TimerState} TimerState */

// TODO: vēlāk no iestatījumiem
const DEFAULT_HOLD_MS = 550;
const INSPECTION_ENABLED = false;

/**
 * @param {{ getHoldMs?: () => number, getInspectionState?: () => boolean, onStopped?: (result: { timeMs: number, startedAt: number, inspectionPenalty: Penalty }) => void }} options
 * @typedef {import('../../core/solve.js').Penalty} Penalty
 */
export function createTimer({ getHoldMs = () => DEFAULT_HOLD_MS, getInspectionState = () => INSPECTION_ENABLED, onStopped = () => {} } = {}) {
  /** @type {TimerState} */
  let state = $state('idle');
  let elapsedMs = $state(0);

  let startTime = 0;
  let frameId = 0;
  let holdTimer = 0;
  let startedAt = 0;
  let inspectionStartTime = 0;
  let inspectionElapsedMs = $state(0);
  /** @type {Penalty} */
  let inspectionPenalty = 'OK';

  /**
  * @param {string} event
  */
  function send(event) {
    const now = performance.now(); // nolasa pirms jebkādas citas darbības
    /** @type {TimerState|null} */
    let next;
    if (getInspectionState() && state === 'idle' && event === 'down') {
      next = 'inspecting';
    } else {
      next = transition(state, event);
    }
    if (!next) return; // notikums šajā stāvoklī nav atļauts
    const old = state;
    leave(old, next);
    state = next;
    enter(next, old, now);
  }

  /**
  * @param {TimerState} newState
  * @param {TimerState} oldState
  * @param {number} now
  */
  function enter(newState, oldState, now) {
    if (newState === 'inspecting' && oldState === 'idle') {
      inspectionStartTime = now;
      inspectionElapsedMs = 0;
      inspectionPenalty = 'OK';

      frameId = requestAnimationFrame(tick);
    } else if (newState === 'holding' || newState === 'inspectionHolding') {
      const holdMs = getHoldMs();

      if (holdMs === 0) {
        send('holdElapsed');
      } else {
        holdTimer = setTimeout(() => send('holdElapsed'), holdMs);
      }
    } else if (newState === 'ready' || newState === 'inspectionReady') {
      elapsedMs = 0;
    } else if (newState === 'running') {
      startedAt = Date.now();
      startTime = now;

      // Pievieno inspekcijas aprēķinus, ja inspekcija ir ieslēgta
      if (oldState === 'inspectionReady') {
        inspectionElapsedMs = startTime - inspectionStartTime;
        inspectionPenalty = calcPenalty(inspectionElapsedMs);
      } else {
        inspectionPenalty = 'OK';
      }

      frameId = requestAnimationFrame(tick);
    } else if (newState === 'stopped') {
      elapsedMs = now - startTime;
      onStopped({ timeMs: elapsedMs, startedAt, inspectionPenalty }); // nodod rezultātu tālāk liciena saglabāšanas funkciju
    }
  }

  /**
   * @param {TimerState} oldState
   * @param {TimerState} newState
   */
  function leave(oldState, newState) {
    if (oldState === 'holding' || oldState === 'inspectionHolding') {
      clearTimeout(holdTimer);
    }

    const inspectingStates = [
      'inspecting',
      'inspectionHolding',
      'inspectionReady'
    ];

    // Pārtrauc inspekcijas laika rādīšanu uz ekrāna, tikai tad, kad iepriekšējais stāv. bija viens no insp. stāv, un nākošais tieši nav neviens no insp. stāv.,
    // lai animācija netiktu pārtraukta, kad lietotājs sāk spiest atstarpes taustiņu inspekcijas laikā, bet atlaiž, pirms beidzas iestatītais taustiņa turēšanas ilgums.
    if (inspectingStates.includes(oldState) && !inspectingStates.includes(newState)
    ) {
      cancelAnimationFrame(frameId);
    }

    // Pārtrauc laika rādīšanu uz ekrāna, ja tiek pamests running stāvoklis, tātad taimeris tika apstādināts.
    if (oldState === 'running') {
      cancelAnimationFrame(frameId);
    }
  }

  function tick() {
    const now = performance.now();

    if (
      state === 'inspecting' ||
      state === 'inspectionHolding' ||
      state === 'inspectionReady'
    ) {
      inspectionElapsedMs = now - inspectionStartTime;
    } else if (state === 'running') {
      elapsedMs = now - startTime;
    } else {
      return;
    }

    frameId = requestAnimationFrame(tick);
  }
  
  /**
  * @param {KeyboardEvent} event
  */
  function onKeydown(event) {
    if (state !== 'running' && event.code !== 'Space') return; // ļauj apstādināt ar jebkuru taustiņu, bet tikai Space atļauj sākt
    event.preventDefault(); // neļauj lapai ritināties
    if (event.repeat) return; // ignorē atkārtotus notikumus, kad taustiņš ir turēts
    send('down');
  }

  /**
  * @param {KeyboardEvent} event
  */
  function onKeyup(event) {
    if (state !== 'stopped' && event.code !== 'Space') return; // ļauj apstādināt ar jebkuru taustiņu
    event.preventDefault();
    send('up');
  }

  // Ja logs zaudē fokusu, taustiņa atlaišanas notikums nekad nenotiek.
  function onBlur() {
    if (state === 'stopped') {
      send('up');
    } else {
      send('cancel');
    }
  }

  return {
    get state() {
      return state;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get inspectionElapsedMs() {
      return inspectionElapsedMs;
    },
    onKeydown,
    onKeyup,
    onBlur,
  };
}
