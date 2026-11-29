
<script>
  import { parseManualTime } from '../../core/manualTime.js';


  /** @typedef {import('../../core/solve.js').Penalty} Penalty */
  /**
   * @type {{
   *   onfinish: (result: { timeMs: number, startedAt: number, inspectionPenalty: Penalty }) => Promise<void>
   * }}
   */
  let { onfinish } = $props();

  let input = $state('');
  let error = $state('');
  let saving = $state(false);

    /**
   * Pārbauda ievadīto laiku un nodod to saglabāšanai.
   * @param {SubmitEvent} event
   */
  async function submit(event) {
    event.preventDefault();

    if (saving) return;

    error = '';

    const timeMs = parseManualTime(input);

    if (timeMs === null) {
      error = 'The time is invalid.';
      return;
    }

    saving = true;

    try {
      await onfinish({
        timeMs,
        startedAt: Date.now(),
        inspectionPenalty: 'OK'
      });

      input = '';
    } catch (err) {
      error = 'Failed to save solve';
      console.error(err);
    } finally {
      saving = false;
    }
  }
</script>

<form onsubmit={submit} class="manual-timer">
  <input
    type="text"
    bind:value={input}
    placeholder="0.00"
    autocomplete="off"
    spellcheck="false"
    disabled={saving}
    aria-label="Input solve time"
    aria-invalid={error ? 'true' : 'false'}
    oninput={() => error = ''}
  />

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
</form>

<style>
  .manual-timer {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
  }

  input {
    width: 100%;
    min-width: 0;
    font-size: clamp(3rem, 12vw, 9rem);
    font-variant-numeric: tabular-nums;
    text-align: center;
    background: transparent;
    color: inherit;
    padding: 2rem;

    border: 2px solid white;
    border-radius: 16px;
    outline: none;
    box-sizing: border-box;
  }

  .error {
    color: var(--error, #dc2626);
    font-size: 1rem;
    text-align: center;
  }
</style>