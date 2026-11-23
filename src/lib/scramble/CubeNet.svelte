<script>
  import { cubeFromScramble } from '../../core/drawScramble.js';

  let { scramble } = $props();

  let cube = $derived(cubeFromScramble(scramble));
  
  const FACES = [
    { index: 0, position: 'up' },
    { index: 1, position: 'left' },
    { index: 2, position: 'front' },
    { index: 3, position: 'right' },
    { index: 4, position: 'back' },
    { index: 5, position: 'down' }
  ];

  /** @type {Record<string, string>} */
  const COLORS = {
    W: '#f5f5f5',
    O: '#ff982b',
    G: '#30b35c',
    R: '#e74545',
    B: '#397ee8',
    Y: '#f4d735'
  };
</script>

<div class="cube-net">
  {#each FACES as { index, position } (index)}
    <div class="face {position}">
      {#each cube[index] as row}
        {#each row as sticker}
          <div
            class="sticker"
            style:background-color={COLORS[sticker]}
          ></div>
        {/each}
      {/each}
    </div>
  {/each}
</div>

<style>
  .cube-net {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 4px;

    width: min(100%, 400px);
    margin: 0 auto;
  }

  .face {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 2px;

    aspect-ratio: 1;
    background: #161616;
    padding: 3px;
    border-radius: 4px;
  }

  .sticker {
    aspect-ratio: 1;
    border-radius: 2px;
    border: 1px solid rgba(0, 0, 0, 0.15);
  }

  .up {
    grid-column: 2;
    grid-row: 1;
  }

  .left {
    grid-column: 1;
    grid-row: 2;
  }

  .front {
    grid-column: 2;
    grid-row: 2;
  }

  .right {
    grid-column: 3;
    grid-row: 2;
  }

  .back {
    grid-column: 4;
    grid-row: 2;
  }

  .down {
    grid-column: 2;
    grid-row: 3;
  }
</style>