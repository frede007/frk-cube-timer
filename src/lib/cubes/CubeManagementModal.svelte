<script>
  import { CUBE_TYPE_OPTIONS, CUBE_TYPES } from '../../core/events.js';

  /** @typedef {import('../../storage/manufacturers.js').Manufacturer} Manufacturer */
  /** @typedef {import('../../storage/cubes.js').Cube} Cube */
  /** @typedef {import('../../storage/cubes.js').NamedCube} NamedCube */
  /** @typedef {Omit<Cube, 'id' | 'archived'>} CubeProps */
  /** @typedef {import('../../core/scramble.js').ScrambleType} ScrambleType */

  /**
   * @type {{
   *   manufacturers: Manufacturer[],
   *   cubes: NamedCube[],
   *   oncreatemanufacturer: (name: string) => Promise<Manufacturer>,
   *   oncreatecube: (cubeProps: CubeProps) => Promise<Cube>,
   *   onarchivecube: (cubeId: string) => Promise<void>,
   *   onarchivemanufacturer: (manufacturerId: string) => Promise<void>,
   *   onchanged: () => Promise<void>,
   *   onclose: () => void
   * }}
   */
  let {
    manufacturers,
    cubes,
    oncreatemanufacturer,
    oncreatecube,
    onarchivecube,
    onarchivemanufacturer,
    onchanged,
    onclose
  } = $props();

  /** @type {HTMLDialogElement} */
  let dialog;

  $effect(() => {
    dialog?.showModal();
  });

  /** @type {'overview' | 'manufacturer' | 'cube' | 'editCube'} */
  let view = $state('overview');

  let error = $state('');
  let busy = $state(false);
  let refreshFailed = $state(false);

  let typeFilter = $state('');
  let selectedCubeId = $state('');

  const filteredCubes = $derived(
    cubes.filter(cube => typeFilter === '' || cube.cubeType === typeFilter)
  );

  const selectedCube = $derived(
    cubes.find(cube => cube.id === selectedCubeId)
  );


  /**
   * Maina kubu veidu filtru.
   * @param {string} value
   */
  function changeTypeFilter(value) {
    typeFilter = value;

    if (value !== '' && selectedCube && selectedCube.cubeType !== value) {
      selectedCubeId = '';
    }
  }

  /**
   * Maina izvēlēto kubu un pielāgo kuba veida filtru.
   * @param {string} cubeId
   */
  function changeCubeSelection(cubeId) {
    selectedCubeId = cubeId;

    const cube = cubes.find(c => c.id === cubeId);

    if (cube) {
      typeFilter = cube.cubeType;
    }
  }


  let name = $state('');
  let manufacturerId = $state('');

  /** @type {ScrambleType | ''} */
  let cubeType = $state('');

  let releaseDate = $state('');
  let preferredManufacturerId = $state('');

  function openManufacturerForm() {
    name = '';
    error = '';
    view = 'manufacturer';
  }

  function openCubeForm() {
    name = '';
    manufacturerId = manufacturers.some(m => m.id === preferredManufacturerId)
      ? preferredManufacturerId
      : '';

    cubeType = CUBE_TYPES.find(type => type === typeFilter) ?? '';
    releaseDate = '';
    error = '';

    view = 'cube';
  }

  function returnToOverview() {
    error = '';
    view = 'overview';
  }

  /**
   * Atjaunina lietotnes datus pēc izmaiņu saglabāšanas.
   */
  async function refreshAfterChange() {
    try {
      await onchanged();
    } catch {
      refreshFailed = true;
      error = 'Changes were saved, but the data could not be refreshed. Please reload the application.';
    }
  }

  /**
   * Saglabā jaunu ražotāju vai kubu.
   * @returns {Promise<void>}
   */
  async function saveForm() {
    if (busy || refreshFailed || view === 'overview') return;

    const trimmedName = name.trim();
    error = '';

    if (!trimmedName) {
      error = 'Name cannot be empty.';
      return;
    }

    if (view === 'cube') {
      if (!manufacturerId) {
        error = 'Select a manufacturer.';
        return;
      }

      if (cubeType === '') {
        error = 'Select a cube type.';
        return;
      }
    }

    busy = true;

    try {
      if (view === 'manufacturer') {
        const manufacturer = await oncreatemanufacturer(trimmedName);

        preferredManufacturerId = manufacturer.id;
      }

      if (view === 'cube') {
        // Atkārtoti pārbauda kuba veidu tipa
        if (cubeType === '') {
          throw new Error('Select a cube type.');
        }

        const cube = await oncreatecube({
          manufacturerId,
          name: trimmedName,
          cubeType,
          releaseDate: releaseDate || null
        });

        selectedCubeId = cube.id;
        typeFilter = cube.cubeType;
      }

      returnToOverview();

      await refreshAfterChange();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to save data.';
    } finally {
      busy = false;
    }
  }

  /**
   * Apstrādā modālā loga aizvēršanas pieprasījumu.
   * @param {Event} event
   */
  function handleCancel(event) {
    if (busy) {
      event.preventDefault();
      return;
    }

    if (view !== 'overview') {
      event.preventDefault();
      returnToOverview();
    }
  }

  /**
   * 
   */
  function openEditCubeForm() {
    if (!selectedCube) return;

    name = selectedCube.name;
    manufacturerId = selectedCube.manufacturerId;
    cubeType = selectedCube.cubeType;
    releaseDate = selectedCube.releaseDate ?? '';

    error = '';
    view = 'editCube';
  }

  /**
   * Arhivē izvēlēto ražotāju un visus tā kubus.
   * @param {string} manufacturerId
   * @returns {Promise<void>}
   */
  async function handleArchiveManufacturer(manufacturerId) {
    if (busy || refreshFailed) return;

    if (!confirm('Are you sure you want to archive this manufacturer and all its cubes? Affected cubes will be deselected from all sessions. Existing solves will be preserved.')) {
      return;
    }

    busy = true;
    error = '';

    try {
      await onarchivemanufacturer(manufacturerId);

      if (selectedCube?.manufacturerId === manufacturerId) {
        selectedCubeId = '';
      }

      if (preferredManufacturerId === manufacturerId) {
        preferredManufacturerId = '';
      }

      await refreshAfterChange();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to archive manufacturer.';
    } finally {
      busy = false;
    }
  }

  /**
   * Arhivē izvēlēto kubu.
   * @param {string} cubeId
   * @returns {Promise<void>}
   */
  async function handleArchiveCube(cubeId) {
    if (busy || refreshFailed) return;

    if (!confirm('Are you sure you want to archive this cube? It will be deselected from all sessions. Existing solves will be preserved.')) {
      return;
    }

    busy = true;
    error = '';

    try {
      await onarchivecube(cubeId);

      if (selectedCubeId === cubeId) {
        selectedCubeId = '';
      }

      await refreshAfterChange();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to archive cube.';
    } finally {
      busy = false;
    }
  }
</script>

<dialog bind:this={dialog} onclose={onclose} oncancel={handleCancel}
        onclick={(event) => {if (event.target === dialog) dialog.close();}}>
  <div class=cube-management>
    <header class="modal-header">
      <h2>
        {#if view === 'overview'}
          Cube management
        {:else if view === 'manufacturer'}
          Add manufacturer
        {:else}
          Add cube
        {/if}
      </h2>

      <button
        type="button"
        class="close-button"
        disabled={busy}
        onclick={() => dialog.close()}
        aria-label="Close"
      >
        ×
      </button>
    </header>

    {#if view === 'overview'}
      <div class="fields">
        <label for="type-filter">Cube type</label>

        <select
          id="type-filter"
          value={typeFilter}
          onchange={(event) => changeTypeFilter(event.currentTarget.value)}
        >
          <option value="">All cube types</option>

          {#each CUBE_TYPE_OPTIONS as option}
            <option value={option.value}>{option.label}</option>
          {/each}
        </select>

        <label for="cube-selector">Cube</label>

        <select
          id="cube-selector"
          value={selectedCubeId}
          onchange={(event) => changeCubeSelection(event.currentTarget.value)}
        >
          <option value="">Select a cube</option>

          {#each filteredCubes as cube (cube.id)}
            <option value={cube.id}>{cube.fullName}</option>
          {/each}
        </select>
      </div>

      {#if selectedCube}
        <button
          onclick={() => handleArchiveCube(selectedCube.id)}
          disabled={busy || refreshFailed}
        >
          Archive cube
        </button>
      {:else if filteredCubes.length === 0}
        <p class="placeholder">No cubes available.</p>
      {:else}
        <p class="placeholder">Select a cube to view its information.</p>
      {/if}

      <div class="actions">
        <button
          onclick={openManufacturerForm}
          disabled={busy || refreshFailed}
        >
          + Manufacturer
        </button>

        <button
          onclick={openCubeForm}
          disabled={busy || refreshFailed || manufacturers.length === 0}
        >
          + Cube
        </button>
      </div>

      {#if manufacturers.length === 0}
        <p class="hint">Add a manufacturer before adding a cube.</p>
      {/if}

    {:else}
      <form onsubmit={(event) => {
          event.preventDefault();
          saveForm();
        }}>
        <div class="fields">
          {#if view === 'manufacturer'}
            <label for="manufacturer-name">Manufacturer name</label>

            <input
              id="manufacturer-name"
              type="text"
              bind:value={name}
              required
              onkeydown={(event) => event.stopPropagation()}
              onkeyup={(event) => event.stopPropagation()}
            />

          {:else}
            <label for="manufacturer">Manufacturer</label>

            <select id="manufacturer" bind:value={manufacturerId} required>
              <option value="" disabled>Select a manufacturer</option>

              {#each manufacturers as manufacturer (manufacturer.id)}
                <option value={manufacturer.id}>{manufacturer.name}</option>
              {/each}
            </select>

            <label for="cube-name">Cube name</label>

            <input
              id="cube-name"
              type="text"
              bind:value={name}
              required
              onkeydown={(event) => event.stopPropagation()}
              onkeyup={(event) => event.stopPropagation()}
            />

            <label for="cube-type">Cube type</label>

            <select id="cube-type" bind:value={cubeType} required>
              <option value="" disabled>Select a cube type</option>

              {#each CUBE_TYPE_OPTIONS as option}
                <option value={option.value}>{option.label}</option>
              {/each}
            </select>

            <label for="release-date">Release date (optional)</label>

            <input
              id="release-date"
              type="date"
              bind:value={releaseDate}
              onkeydown={(event) => event.stopPropagation()}
              onkeyup={(event) => event.stopPropagation()}
            />
          {/if}
        </div>

        <div class="actions">
          <button
            type="button"
            onclick={returnToOverview}
            disabled={busy}
          >
            Cancel
          </button>

          <button type="submit" disabled={busy || refreshFailed || name.trim() === ''}>
            {busy ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    {/if}

    {#if error}
      <p class="error" role="alert">{error}</p>
    {/if}
  </div>
</dialog>

<style>
  dialog {
    width: min(440px, calc(100vw - 32px));
    max-height: 90dvh;
    box-sizing: border-box;
    border: 1px solid #888;
    border-radius: 12px;
    padding: 0;
    overflow-y: auto;
    background: var(--bg);
    color: var(--fg);
  }

  .cube-management {
    padding: 1.5rem;
  }

  dialog::backdrop {
    background: rgba(0, 0, 0, 0.5);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20px;
  }

  .modal-header h2 {
    margin: 0;
  }

  .fields {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .fields input,
  .fields select {
    width: 100%;
    box-sizing: border-box;
    padding: 10px;
    margin-bottom: 8px;
    font: inherit;
  }

  .actions {
    display: flex;
    justify-content: center;
    gap: 10px;
    margin-top: 20px;
  }

  .actions button {
    background: #585858;
    border: 1px solid #ccc;
    padding: 0.25rem 1rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    cursor: pointer;
    width: 35%;
  }

  .actions button:hover {
    background-color: #8f8f8f;
    border-color: none;
  }

  .placeholder {
    text-align: center;
    opacity: 0.6;
    padding: 20px 0;
  }

  .hint {
    font-size: 0.85rem;
    opacity: 0.7;
  }

  .error {
    color: #dc2626;
    font-size: 0.9rem;
  }
</style>