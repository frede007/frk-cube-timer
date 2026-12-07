<script>
  /** @typedef {import('../../storage/cubes.js').NamedCube} NamedCube */

  /**
   * @type {{
   *   compatibleCubes: NamedCube[],
   *   currentCubeId: string | null,
   *   onselect: (cubeId: string | null) => Promise<void>
   * }}
   */
  let { compatibleCubes, currentCubeId, onselect } = $props();

  /** @param {Event} event */
  async function handleChange(event) {
    const select = /** @type {HTMLSelectElement} */ (event.currentTarget);

    await onselect(select.value || null);
  }
</script>

<div class="cube-selector">
  <label for="cube-select">Cube:</label>

  <select
    id="cube-select"
    value={currentCubeId ?? ''}
    onchange={handleChange}
  >
    <option value="">No cube selected</option>

    {#each compatibleCubes as cube (cube.id)}
      <option value={cube.id}>
        {cube.fullName}
      </option>
    {/each}
  </select>
</div>

<style>
  .cube-selector {
    display: flex;
    align-items: center;
    gap: 0.5rem;

    flex: 1;
    min-width: 0;
  }

  select {
    flex: 1;
    min-width: 0;
    padding: 0.4rem 0.6rem;
    font: inherit;
    color: inherit;
    background: var(--bg);
    border: 1px solid #888;
    border-radius: 6px;
    cursor: pointer;
  }
</style>