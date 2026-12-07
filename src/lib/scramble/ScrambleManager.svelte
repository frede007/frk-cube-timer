<script>
  import CubeSelector from './CubeSelector.svelte';
  import EventSelector from './EventSelector.svelte';
  /** @typedef {import('../../core/events.js').EventType} EventType*/

  let { timerState, newscramble, currentEvent, onchangeevent, onchangecube, compatibleCubes, currentCubeId } = $props();

  /** @param {(*)} scramble */
  function copyScramble(scramble) {
    navigator.clipboard.writeText(scramble)
  }

  let changingEvent = $state(false);
  let eventError = $state('');

  /**
   * Maina izvēlēto disciplīnu.
   * @param {EventType} eventType
   */
  async function handleChangeEvent(eventType) {
    if (changingEvent || eventType === currentEvent) return;

    changingEvent = true;
    eventError = '';

    try {
      await onchangeevent(eventType);
    } catch (error) {
      console.error('Failed to change event:', error);
      eventError = 'Failed to change event.';
    } finally {
      changingEvent = false;
    }
  }

  /**
   * Maina aktīvajā sesijā izvēlēto kubu.
   * @param {string | null} cubeId
   * @returns {Promise<void>}
   */
  async function handleChangeCube(cubeId) {
    if (changingEvent) return;

    changingEvent = true;
    eventError = '';

    try {
      await onchangecube(cubeId);
    } catch (error) {
      console.error('Failed to change event:', error);
      eventError = 'Failed to change event.';
    } finally {
      changingEvent = false;
    }
  }

</script>

<div class="scr-manager">
  <EventSelector {currentEvent} onselect={handleChangeEvent} />

  <CubeSelector {compatibleCubes} {currentCubeId} onselect={handleChangeCube} />

  {#if eventError}
    <p class="error" role="alert">{eventError}</p>
  {/if}

  <button
    type="button"
    class="btn-gen"
    disabled={timerState !== 'idle'}
    onclick={newscramble}
  >
    ↻
  </button>
</div>

<style>
  .scr-manager {
    display: flex;
    align-items: center;
    gap: 0.5rem;

    width: 100%;
    max-width: 700px;
    min-width: 0;
    box-sizing: border-box;
  }

  .btn-gen {
    background: #2c2c2c;
    border: 1px solid #ccc;
    padding: 0.25rem 0.6rem;
    border: 1px solid #ccc;
    border-radius: 6px;
    cursor: pointer;

    font-weight: bold;
    font-size: 1.2rem;
  }

  .btn-gen:disabled {
    cursor: default;
  }
</style>