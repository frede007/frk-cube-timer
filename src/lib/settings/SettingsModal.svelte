<script>
  import { untrack } from 'svelte';
  import { STAT_DEFINITIONS } from '../../core/stats';
  import { DEFAULT_SETTINGS } from '../../core/settings.js';
  import { exportBackup, importBackup } from '../../storage/backup.js';

  /** @typedef {import('../../core/settings.js').Settings} Settings */

  /**
   * @type {{
   *   settings: Settings,
   *   onsave: (settings: Settings) => void,
   *   onclose: () => void
   * }}
   */
  let { settings, onsave, onclose } = $props();

  /** @type {HTMLDialogElement} */
  let dialog;

  $effect(() => {
    dialog?.showModal();
  });

  // Izveido sākotnējo iestatījumu kopiju, neatkarīgai rediģēšanai.
  // Untrack novērš to, ka inicializācijas laikā veiktās nolasīšanas darbības tiek reģistrētas kā atkarības.
  let draft = $state(untrack(() => ({
    ...settings,
    enabledStats: [...settings.enabledStats]
  })));

  let error = $state('');

  function submit() {
    error = '';

    if (
      draft.holdMs === undefined ||
      !Number.isInteger(draft.holdMs) ||
      draft.holdMs < 1 ||
      draft.holdMs > 1000
    ) {
      error = 'Hold duration must be between 1 and 1000 ms.';
      return;
    }

    try {
      // $state.snapshot izveido nereaktīvu kopiju ar reaktīvā objekta pašreizējām vērtībām, 
      // iekļaujot iekšējos masīvus.
      onsave($state.snapshot(draft));
      dialog?.close();
    } catch (err) {
      console.error('Failed to save settings:', err);
      error = 'Failed to save settings.';
    }
  }

  /**
   * Atjauno noklusējuma iestatījumus.
   */
  function restoreDefaults() {
    draft = {
      ...DEFAULT_SETTINGS,
      enabledStats: [...DEFAULT_SETTINGS.enabledStats]
    };

    error = '';
  }

  /** @type {HTMLInputElement} */
  let importInput;

  /**
   * Apstrādā importējamā faila izvēli.
   * @param {*} event
   */
  async function handleImportChange(event) {
    error = '';
    
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file) return;

    try {
      await importBackup(file);

      location.reload(); 
    } catch (err) {
      console.error('Failed to import backup:', err);
      error = 'Failed to import backup.';
    } finally {
      input.value = ''; // lai to pašu failu varētu izvēlēties atkārtoti
    }
  }
</script>

<dialog bind:this={dialog} onclose={onclose}
        onclick={(event) => {if (event.target === dialog) dialog.close();}}>
  <header>
    <h2>Settings</h2>
  </header>

  <div class="content">
    <section>
      <h3>Timer settings</h3>

      <div class="setting-row">
        <span>Space hold duration</span>

        <div class="toggle-group">
          <button
            class:active={!draft.holdEnabled}
            onclick={() => draft.holdEnabled = false}
          >
            Off
          </button>

          <button
            class:active={draft.holdEnabled}
            onclick={() => draft.holdEnabled = true}
          >
            On
          </button>
        </div>
      </div>

      <div class="setting-row">
        <label for="hold-duration">Duration (ms)</label>

        <input
          id="hold-duration"
          type="number"
          min="1"
          max="1000"
          step="1"
          onkeydown={(event) => event.stopPropagation()}
          onkeyup={(event) => event.stopPropagation()}
          bind:value={draft.holdMs}
          disabled={!draft.holdEnabled}
        />
      </div>

      <div class="setting-row">
        <span>Inspection</span>

        <div class="toggle-group">
          <button
            class:active={!draft.inspectionEnabled}
            onclick={() => draft.inspectionEnabled = false}
          >
            Off
          </button>

          <button
            class:active={draft.inspectionEnabled}
            onclick={() => draft.inspectionEnabled = true}
          >
            On
          </button>
        </div>
      </div>

      <div class="setting-row">
        <span>Timer display</span>

        <div class="toggle-group">
          <button
            class:active={!draft.hideTime}
            onclick={() => draft.hideTime = false}
          >
            Show time
          </button>

          <button
            class:active={draft.hideTime}
            onclick={() => draft.hideTime = true}
          >
            Hide time
          </button>
        </div>
      </div>

      <div class="setting-row">
        <span>Manual time entry</span>

        <div class="toggle-group">
          <button
            class:active={!draft.manualTimerEntry}
            onclick={() => draft.manualTimerEntry = false}
          >
            Off
          </button>

          <button
            class:active={draft.manualTimerEntry}
            onclick={() => draft.manualTimerEntry = true}
          >
            On
          </button>
        </div>
      </div>

    </section>

    <section>
      <h3>Session statistics</h3>

      <div class="stat-options">
        {#each STAT_DEFINITIONS as stat (stat.id)}
          <label class="stat-option">
            <input
              type="checkbox"
              value={stat.id}
              bind:group={draft.enabledStats}
            />

            {stat.label}
          </label>
        {/each}
      </div>
    </section>

    <section>
      <h3>Import & Export</h3>


      <div class="export-options">
        <button class="btn" type="button" onclick={exportBackup}>
          Export backup
        </button>

        <button class="btn" type="button" onclick={() => importInput.click()}>
          Import backup
        </button>

        <input
          type="file"
          accept=".json,application/json"
          onchange={handleImportChange}
          bind:this={importInput}
          hidden
        />
      </div>
    </section>

  </div>

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}

  <footer>
    <button onclick={() => dialog?.close()}>
      Cancel
    </button>

    <button onclick={submit}>
      Save
    </button>

    <button onclick={restoreDefaults}>
      Restore defaults
    </button>
  </footer>
</dialog>

<style>
  dialog {
    box-sizing: border-box;
    width: min(560px, 90vw);
    max-height: 85vh;
    overflow-y: auto;
    padding: 2rem 1.5rem;
    border: 1px solid #888;
    border-radius: 0.75rem;
    background: var(--bg);
    color: var(--fg);
  }

  dialog::backdrop {
    background: rgb(0 0 0 / 0.6);
  }

  header,
  footer {
    display: flex;
    align-items: center;
    justify-content: space-between;

    gap: 0.5rem;
  }

  footer {
    align-items: stretch;
  }

  header h2 {
    margin: 0;
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    margin: 1.5rem 0 1.5rem 0;
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .setting-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .toggle-group {
    display: flex;
  }

  .toggle-group button {
    border-radius: 0;
  }

  .toggle-group button:first-child {
    border-radius: 4px 0 0 4px;
  }

  .toggle-group button:last-child {
    border-radius: 0 4px 4px 0;
  }

  button.active {
    background: var(--accent, #a63aff);
    color: white;
  }

  input[type="number"] {
    width: 80px;
  }

  input:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .stat-options {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .stat-option {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .error {
    color: var(--error, #dc2626);
  }

  footer button {
    background: #585858;
    border: 1px solid #ccc;
    padding: 0.25rem 1rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    cursor: pointer;
    width: 27%;
  }

  .export-options {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
  }

  .export-options button {
    background: #585858;
    border: 1px solid #ccc;
    padding: 0.25rem 1rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    cursor: pointer;
    width: 30%;
  }
</style>