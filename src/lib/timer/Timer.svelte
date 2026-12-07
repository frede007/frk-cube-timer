<script>
  import { createTimer } from './timer.svelte.js';
  import TimerDisplay from './TimerDisplay.svelte';
  import { formatTime, formatInspectionTime } from '../../core/formatTime.js';

  /** @typedef {import('../../core/timerMachine.js').TimerState} TimerState*/
  /** @typedef {import('../../core/solve.js').Penalty} Penalty */
  /** @typedef {{ timeMs: number, startedAt: number, inspectionPenalty: Penalty }} TimerResult */

  /**
   * @type {{
   *  onfinish?: (result: TimerResult) => void,
   *  onstatechange?: (state: TimerState) => void,
   *  hidetime: boolean,
   *  holdenabled: boolean,
   *  holdms: number,
   *  inspectionenabled: boolean
   *  }}
   */

  let { onfinish, onstatechange, hidetime, holdenabled, holdms, inspectionenabled } = $props();

  const timer = createTimer({
    getHoldMs: () => holdenabled ? holdms : 0,
    getInspectionState: () => inspectionenabled,
    onStopped: (result) => onfinish?.(result)
  });

  const isInspecting = $derived(
    timer.state === 'inspecting' ||
    timer.state === 'inspectionHolding' ||
    timer.state === 'inspectionReady'
  );

  // Taimera attēlošanas implementācija, attēlo laiku, vai vārdu "Solving", ja laiks paslēpts
  function display() {
    if (isInspecting) {
      return formatInspectionTime(timer.inspectionElapsedMs)
    } else if (hidetime && timer.state === 'running') {
      return "Solving";
    } else {
      return formatTime(timer.elapsedMs);
    }
  }

  const displayText = $derived(display());

  $effect(() => {
    onstatechange?.(timer.state)
  })
</script>

<svelte:window onkeydown={timer.onKeydown} onkeyup={timer.onKeyup} onblur={timer.onBlur} />

<TimerDisplay text={displayText} state={timer.state} />

