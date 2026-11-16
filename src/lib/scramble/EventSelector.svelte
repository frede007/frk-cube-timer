<script>
  import { EVENTS } from '../../core/events.js';

  let { currentEvent, onselect } = $props();

  /** @param {*} event*/
  function handleChange(event) {
    onselect(event.currentTarget.value);
  }
</script>

<div class="event-selector">
  <label for="event-select">Event type:</label>

  <select
    id="event-select"
    value={currentEvent}
    onchange={handleChange}
  >
    {#each Object.entries(EVENTS) as [id, event] (id)}
      <option value={id}>
        {event.name}
      </option>
    {/each}
  </select>
</div>

<style>
  .event-selector {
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