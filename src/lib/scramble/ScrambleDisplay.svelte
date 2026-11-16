<script>

  let { scramble } = $props();

  /** @param {(*)} scramble */
  function copyScramble(scramble) {
    navigator.clipboard.writeText(scramble)
  }


</script>

<div class="scramble">
  <button type="button" class="btn-scr" 
    class:compact={scramble.length > 120} 
    class:dense={scramble.length > 280} 
    onclick={() => copyScramble(scramble)}>
      {scramble}
  </button>
</div>

<style>
  .scramble {
    width: 100%;
    max-height: 35vh;
    min-width: 0;
    box-sizing: border-box;

    border: 1px solid white;
    border-radius: 12px;
    padding: 1rem;

    overflow-y: auto;
  }

  .btn-scr {
    display: block;
    width: 100%;

    font: inherit;
    font-size: clamp(1.2rem, 2.5vw, 2rem);
    line-height: 1.3;

    color: inherit;
    background: transparent;
    border: none;
    padding: 0;

    text-align: center;
    white-space: pre-line;
    overflow-wrap: anywhere;
    user-select: none;
    cursor: pointer;
  }

  .btn-scr.compact {
    font-size: clamp(1rem, 1.8vw, 1.4rem);
  }

  .btn-scr.dense {
    font-size: clamp(0.8rem, 1.3vw, 1.1rem);
  }
</style>