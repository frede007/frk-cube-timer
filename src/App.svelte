<script>
  import { onMount } from 'svelte';
  import { createSession, listSessions , deleteSession , updateSession } from './storage/sessions.js';
  import { listSolves , saveSolve, deleteSolve , updateSolve } from './storage/solves.js';
  import Timer from './lib/timer/Timer.svelte';
  import { createSolve } from './core/solve.js';
  import { generateScramble } from './core/scramble.js';
  import SolveList from './lib/solves/SolveList.svelte';
  import ScrambleDisplay from './lib/scramble/ScrambleDisplay.svelte';
  import SolveDetails from './lib/solves/SolveDetails.svelte';
  import SessionSelector from './lib/sessions/SessionSelector.svelte';
  import SessionManager from './lib/sessions/SessionManager.svelte';
  import ScrambleManager from './lib/scramble/ScrambleManager.svelte';
  import { EVENTS, getEventScramble } from './core/events.js';
  import CubeNet from './lib/scramble/CubeNet.svelte'
  import ManualTimerInput from './lib/timer/ManualTimerInput.svelte';
  import { clearSessionSolves } from './storage/sessions.js';
  import { loadSettings, saveSettings } from './storage/settings.js';
  import SettingsModal from './lib/settings/SettingsModal.svelte';
  import CubeManagementModal from './lib/cubes/CubeManagementModal.svelte';
  import { listManufacturers, createOrRestoreManufacturer, updateManufacturer, archiveManufacturer } from './storage/manufacturers.js';
  import { listCubes, createCube, updateCube, archiveCube } from './storage/cubes.js';

  /** @typedef {import('./storage/solves.js').SavedSolve} SavedSolve */
  /** @typedef {import('./storage/sessions.js').Session} Session*/
  /** @typedef {import('./core/events.js').EventType} EventType*/
  /** @typedef {import('./core/solve.js').Penalty} Penalty*/
  /** @typedef {import('./core/settings.js').Settings} Settings */
  /** @typedef {import('./storage/manufacturers.js').Manufacturer} Manufacturer */
  /** @typedef {import('./storage/cubes.js').NamedCube} NamedCube */
  /** @typedef {import('./storage/cubes.js').Cube} Cube */

  /** @type {SavedSolve[]} */
  let solves = $state([]);

  /** @type {Session[]}*/
  let sessions = $state([]);

  /** @type {string | null}*/
  let activeSessionId = $state(null);

  let currentScramble = $state(generateScramble('333'));

  /** @type {EventType} */
  let currentEvent = $state('333');

  let timerState = $state('idle');

  let loading = $state(true);
  let storageError = $state('');

  // Settings
  let settings = $state(loadSettings());

  let settingsOpen = $state(false);


  // Sākotnējā datu ielādes funkcija, kad lietotājs atver taimeri
  async function loadInitialData() {
    try {
      

      sessions = await listSessions();

      // Ja nav neviena sesija, izveido noklusējuma sesiju
      if (sessions.length === 0) {
        const session = await createSession('Default');
        sessions = [session];
      }

      const savedSessionId = localStorage.getItem('activeSessionId');

      // Mēģina iegūt iepriekš pēdējo atvērto sesiju no localstorage, ja tāda nav, tad iestata pirmo sesiju sarakstā
      const session = sessions.find(s => s.id === savedSessionId) ?? sessions[0];

      activeSessionId = session.id;
      currentEvent = session.eventType;
      genSetNewScramble();
      localStorage.setItem('activeSessionId', session.id);

      // Iegūst visus orādītās aktīvas sesijas licienus, ievieto tos solves masīvā
      solves = await listSolves(activeSessionId);

      // Ielādē ražotāju un kubu datus
      await refreshCubeData();
    } catch (error) {
      console.error('Failed to load data:', error);
      storageError = 'Failed to load saved data.';
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    loadInitialData();
  });

  // $inspect(solves);
  $inspect(sessions);


  // Iestatījumu funkcijas

  /**
   * Saglabā un nomaina jaunos iestatījumus.
   * @param {Settings} newSettings
   */
  function handleSettingsSave(newSettings) {
    saveSettings(newSettings);
    settings = newSettings;
  }

  function handleCloseSettings() {
    settingsOpen = false;
  }


  // Licienu pārvaldības funkcijas
 
  // Taimera dati (Salikšanas laika dati) tiek padoti liciena saglabāšanas funkcijai.
  /**
  * @param {{ timeMs: number, startedAt?: number, inspectionPenalty?: Penalty }} result
  */
  async function handleFinish({ timeMs, startedAt = Date.now(), inspectionPenalty = 'OK' }) {
    const sessionId = activeSessionId;

    if (!sessionId || loading || storageError) {
      throw new Error('Cannot save solve right now.');
    }

    try {
      const solve = createSolve({
        timeMs,
        startedAt,
        scramble: currentScramble,
        eventType: currentEvent,
        inspectionPenalty,
        cubeId: activeSession?.cubeId ?? null
      });

      const savedSolve = await saveSolve(sessionId, solve);

      solves.push(savedSolve);
      genSetNewScramble();
    } catch (error) {
      console.error('Failed to save solve:', error);
      storageError = 'Failed to save solve.';
      throw error;
    }
  }

  // Laika dzēšanas funkcija
  /**
   * @param {number} solveNumber
  */
  async function handleDeleteSolve(solveNumber) {
    if (!activeSessionId || !selectedSolve || selectedSolve.number !== solveNumber) {
      throw new Error('Cannot delete solve');
    }

    const sessionId = activeSessionId;

    await deleteSolve(sessionId, solveNumber);

    // Ja izdzēstā liciena sesija vēl ir aktīva, tad izfiltrē izdzēsto licienu no licienu saraksta
    if (activeSessionId === sessionId) {
      solves = solves.filter(solve => solve.number !== solveNumber);
    }

    if (selectedSolve?.sessionId === sessionId &&
        selectedSolve.number === solveNumber) {
      handleCloseSolve(); // Aizver SolveDetails logu pēc dzēšanas
    }
  }

  /** @type {SavedSolve | null} */
  let selectedSolve = $state(null);

  /** 
   * @param {SavedSolve} solve
   * @returns {void}
  */
  function handleSelectSolve(solve) {
    selectedSolve = solve;
  }

  function handleCloseSolve() {
    selectedSolve = null;
  }

  /**
   * Mēģina atjaunot liciena datus
   * @param {any} changes
   * @returns {Promise<void>}
   */
  async function handleUpdateSolve(changes) {
    if (!selectedSolve || !activeSessionId) {
      throw new Error('Cannot update solve');
    };

    const sessionId = activeSessionId;

    const number = selectedSolve.number;

    await updateSolve(sessionId, number, changes);

    // Ja liciena sesija vēl ir aktīva, tad atjauno licienu arī solves masīvā
    if (activeSessionId === sessionId) {
      solves = solves.map(solve =>
        solve.number === number ? { ...solve, ...changes } : solve
      );
    }

    if (selectedSolve?.number === number &&
        selectedSolve?.sessionId === sessionId
    ) {
      selectedSolve = { ...selectedSolve, ...changes };
    }
  }

  
  // Sesiju pārvaldības funkcijas

  /**
   * Atver sesiju pēc padotā ID, iestata to kā aktīvo sesiju localstorage, iestata sesijas disciplīnu kā aktīvo, mēģina iegūt sesijas licienus
   * @param {string} sessionId
   */
  async function handleSelectSession(sessionId) {
    if (sessionId === activeSessionId) return;

    const session = sessions.find(s => s.id === sessionId);
    if (!session) return;

    activeSessionId = sessionId;
    localStorage.setItem('activeSessionId', sessionId);
    currentEvent = session.eventType;
    genSetNewScramble();

    selectedSolve = null;
    loading = true;
    storageError = '';

    try {
      solves = await listSolves(sessionId);
    } catch (error) {
      console.error('Failed to load solves for the selected session:', error);
      storageError = 'Failed to load solves for the selected session.';
    } finally {
      loading = false;
    }
  }

  let sessionManagerOpen = $state(false);
  
  function openSessionManager() {
    sessionManagerOpen = true;
  }

  function closeSessionManager() {
    sessionManagerOpen = false;
  }

  /** @param {string} name */
  async function handleCreateSession(name) {
    const session = await createSession(name);

    sessions = [...sessions, session];

    // TODO: Add a specific error, when the session is created but the selection fails.
    await handleSelectSession(session.id);
  }

  /** @param {string} sessionId */
  async function handleDeleteSession(sessionId) {
    if (!sessionId) {
      throw new Error('Cannot delete session');
    };

    await deleteSession(sessionId);

    sessions = sessions.filter(session => session.id !== sessionId);

    if (activeSessionId === sessionId) {
      await handleSelectSession(sessions[0].id);
    }
    // TODO: add different error for failing to switch sessions
  }

  /** @param {string} sessionId 
    * @param {Partial<Pick<Session, 'name' | 'eventType' | 'cubeId'>>} changes
  */
  async function handleUpdateSession(sessionId, changes) {
    if (!sessionId) {
      throw new Error('Cannot update session');
    };

    await updateSession(sessionId, changes);

    sessions = sessions.map(session => 
      session.id === sessionId ? { ...session, ...changes } : session
    );
  }

  /**
  * Ģenerē un iestata jaunu sajaukumu.
  */
  function genSetNewScramble() {
    const scrambleType = getEventScramble(currentEvent);
    currentScramble = generateScramble(scrambleType);
  }

  /**
   * Atjaunina sesijas disciplīnu un sajaukumu.
   * @param {EventType} eventType
   */
  async function handleChangeEvent(eventType) {
    if (!activeSessionId || !activeSession) return;

    // Iegūst sesijai pievienotā kuba ID
    let cubeId = activeSession.cubeId;

    // Iegūst kubu no ID
    const cube = cubes.find(c => c.id === cubeId);

    // Noņem kuba atlasi, ja tas nav saderīgs ar jauno disciplīnu.
    if (!cube || cube.cubeType !== getEventScramble(eventType)) {
      cubeId = null;
    }

    await handleUpdateSession(activeSessionId, { eventType, cubeId });

    currentEvent = eventType;
    genSetNewScramble();
    sessions = await listSessions();
  }

  let resettingSession = $state(false);

  /**
   * Pēc apstiprinājuma dzēš visus aktīvās sesijas licienus.
   */
  async function resetCurrentSession() {
    if (!activeSessionId || loading || resettingSession) return;

    const confirmed = window.confirm(
      'Confirm session reset?'
    );

    if (!confirmed) return;

    const sessionId = activeSessionId;
    resettingSession = true;

    try {
      await clearSessionSolves(sessionId);

      if (activeSessionId === sessionId) {
        solves = [];
      }
    } catch (error) {
      console.error('Failed to reset session:', error);
      window.alert('Failed to delete all solves for the session.');
    } finally {
      resettingSession = false;
    }
  }

  // Aktīvās sesijas objekts
  const activeSession = $derived(sessions.find(session => session.id === activeSessionId));

  // Sesijas aktīva kuba id
  const currentCubeId = $derived(activeSession?.cubeId ?? null);

  // Ražotāju un kubu pārvaldības funkcijas
  /** @type {Manufacturer[]} */
  let manufacturers = $state([]);

  /** @type {NamedCube[]} */
  let allCubes = $state([]);
  const cubes = $derived(allCubes.filter(cube => !cube.archived));

  let showCubeManagement = $state(false);

  /**
   * Atjaunina ražotāju un kubu sarakstus.
   * @returns {Promise<void>}
   */
  async function refreshCubeData() {
    const [loadedManufacturers, loadedCubes] = await Promise.all([
      listManufacturers(),
      listCubes(true)
    ]);

    manufacturers = loadedManufacturers;
    allCubes = loadedCubes;
  }

  /**
   * Atjaunina datus pēc ražotāju vai kubu izmaiņām.
   * @returns {Promise<void>}
   */
  async function refreshManagementData() {
    const [loadedManufacturers, loadedCubes, loadedSessions] = await Promise.all([
      listManufacturers(),
      listCubes(true),
      listSessions()
    ]);

    manufacturers = loadedManufacturers;
    allCubes = loadedCubes;
    sessions = loadedSessions;
  }

  const compatibleCubes = $derived(
    activeSession
      ? cubes.filter(cube => cube.cubeType === getEventScramble(activeSession.eventType))
      : []
  );

  /**
   * Pievieno jaunu ražotāju vai atjauno arhivētu ražotāju.
   * @param {string} name
   * @returns {Promise<Manufacturer>}
   */
  async function handleCreateManufacturer(name) {
    return await createOrRestoreManufacturer(name);
  }

  /**
   * Saglabā ražotāja jauno nosaukumu.
   * @param {string} manufacturerId
   * @param {string} newName
   */
  async function handleUpdateManufacturer(manufacturerId, newName) {
    await updateManufacturer(manufacturerId, newName);
  }

  /**
   * Pievieno jaunu kubu.
   * @param {Omit<Cube, 'id' | 'archived'>} cubeProps
   * @returns {Promise<Cube>}
   */
  async function handleCreateCube(cubeProps) {
    return await createCube(cubeProps);
  }

  /**
   * Atjaunina kuba datus.
   * @param {string} cubeId
   * @param {Partial<Cube>} changes
   */
  async function handleUpdateCube(cubeId, changes) {
    await updateCube(cubeId, changes);
  }

  /**
   * Arhivē kubu un noņem tā atlasi sesijās.
   * @param {string} cubeId
   * @returns {Promise<void>}
   */
  async function handleArchiveCube(cubeId) {
    await archiveCube(cubeId);
  }

  /**
   * Arhivē ražotāju un visus tā kubus.
   * @param {string} manufacturerId
   * @returns {Promise<void>}
   */
  async function handleArchiveManufacturer(manufacturerId) {
    await archiveManufacturer(manufacturerId);
  }


  /**
   * Atjaunina sesijas kubu.
   * @param {string} cubeId
   */
  async function handleChangeCube(cubeId) {
    if (!activeSessionId) return;

    await handleUpdateSession(activeSessionId, { cubeId });

    sessions = await listSessions();
  }

</script>


<div class="app-layout">
  <button
    class="header-btn settings-btn"
    onclick={() => settingsOpen = true}
    title="Settings"
    disabled={timerState !== 'idle'}
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3
        M4.93 4.93l2.12 2.12m9.9 9.9 2.12 2.12
        M4.93 19.07l2.12-2.12m9.9-9.9 2.12-2.12" />
      <circle cx="12" cy="12" r="7" />
    </svg>
  </button>

  <button
    class="header-btn cube-management-btn"
    title="Manage cubes"
    onclick={() => showCubeManagement = true}
    disabled={timerState !== 'idle'}
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      {#each Array(9) as _, i}
        <rect
          x={2 + (i % 3) * 7}
          y={2 + Math.floor(i / 3) * 7}
          width="6"
          height="6"
          rx="0.7"
          stroke-width="1.4"
        />
      {/each}
    </svg>
  </button>


  <header class="scramble-header">
    <ScrambleManager newscramble={genSetNewScramble} 
      timerState={timerState} 
      currentEvent={currentEvent} 
      onchangeevent={handleChangeEvent}
      onchangecube={handleChangeCube}
      compatibleCubes={compatibleCubes}
      currentCubeId={currentCubeId}
    />

    <ScrambleDisplay scramble={currentScramble} />

  </header>

  <main>
    <aside class="side">
      <div class="list-box">
        {#if loading}
          <p>Loading solves...</p>
        {:else if storageError}
          <p role="alert">{storageError}</p>
        {:else}
          <div class="session-controls">
            <div class="selector-wrapper">
              <SessionSelector
                {sessions}
                {activeSessionId}
                onselect={handleSelectSession}
              />
            </div>

            <button class="btn manage-btn" onclick={openSessionManager}>
              Manage
            </button>
            <button
              type="button"
              class="reset-button"
              onclick={resetCurrentSession}
              disabled={resettingSession}
              title="Reset session"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              >
                <path d="M18 6 6 18 M6 6 18 18" />
              </svg>
            </button>
          </div>
          <SolveList {solves} onselect={handleSelectSolve} settings={settings} />
        {/if}
      </div>
    </aside>

    <section class="center">
    {#if settings.manualTimerEntry}
      <ManualTimerInput onfinish={handleFinish} />
    {:else}
      <div class='timer'>
        <Timer onstatechange={(state) => timerState = state} 
               onfinish={handleFinish} 
               hidetime={settings.hideTime}
               holdenabled={settings.holdEnabled}
               holdms={settings.holdMs}
               inspectionenabled={settings.inspectionEnabled}/>
      </div>
    {/if}
    </section>

    {#if getEventScramble(currentEvent) === '333'}
      <aside class="cube-side">
        <CubeNet scramble={currentScramble} />
      </aside>
    {/if}
  </main>
</div>

<!-- Modālie logi -->

{#if selectedSolve}
  <SolveDetails 
    solve={selectedSolve} 
    onclose={handleCloseSolve} 
    ondelete={handleDeleteSolve} 
    onupdate={handleUpdateSolve} 
    allCubes={allCubes}
  />
{/if}

{#if sessionManagerOpen}
  <SessionManager
    {sessions}
    {activeSessionId}
    oncreate={handleCreateSession}
    onclose={closeSessionManager}
    onupdate={handleUpdateSession}
    ondelete={handleDeleteSession}
  />
{/if}

{#if settingsOpen}
  <SettingsModal
    {settings}
    onsave={handleSettingsSave}
    onclose={handleCloseSettings}
  />
{/if}

{#if showCubeManagement}
  <CubeManagementModal
    {manufacturers}
    {cubes}
    oncreatemanufacturer={handleCreateManufacturer}
    onupdatemanufacturer={handleUpdateManufacturer}
    oncreatecube={handleCreateCube}
    onupdatecube={handleUpdateCube}
    onarchivecube={handleArchiveCube}
    onarchivemanufacturer={handleArchiveManufacturer}
    onchanged={refreshManagementData}
    onclose={() => showCubeManagement = false}
  />
{/if}
 
<style>
  main {
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr) fit-content(36%) minmax(0, 1fr); /* 3 kolonnas: kreisā, centrālā, labā */
    align-items: center;
  }

  .side {
    align-self: stretch;
    min-height: 0;

    display: flex;
    align-items: stretch;
    justify-content: flex-start;

    margin: 1rem 2rem 1rem 1.5rem;
    box-sizing: border-box;
  }

  .list-box {
    width: 100%;
    height: 100%;
    min-height: 0;

    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;

    border: 1px solid white;
    border-radius: 12px;
    padding: 1rem;
    box-sizing: border-box;
  }

  .center {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .app-layout {
    height: 100vh;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
  }

  .scramble-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;

    width: min(90%, 1150px);
    min-width: 0;
    box-sizing: border-box;

    justify-self: center;
    padding-top: 1rem;

    position: relative;
    z-index: 1;
  }

  .btn {
    background: #585858;
    border: 1px solid #ccc;
    padding: 0.25rem 1rem;
    border-radius: 4px;
    cursor: pointer;
  }

  .session-controls {
    display: flex;
    align-items: stretch;
    gap: 0.5rem;
  }

  .selector-wrapper {
    flex: 6;
    min-width: 0;
  }

  .manage-btn {
    background-color: #1e1e1e;
    color: white;
    flex: 1;
    min-width: 0;
  }

  .manage-btn:hover {
    background-color: #8f8f8f;
  }

  .reset-button {
    width: 2.25rem;
    height: 2.25rem;
    flex-shrink: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 0;
    border: 1px solid currentColor;
    border-radius: 0.375rem;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .reset-button:hover:not(:disabled) {
    color: #dc2626;
  }

  .reset-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .cube-side {
    min-width: 0;
    padding-left: 1rem;
    box-sizing: border-box;
  }

  .timer {
    margin: 1rem 2rem 1rem 3rem;
  }

  .header-btn {
    position: fixed;
    z-index: 10;

    width: 2.75rem;
    height: 2.75rem;
    padding: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 1px solid currentColor;
    border-radius: 0.5rem;
    background: transparent;
    color: inherit;
    cursor: pointer;

    transition: background-color 0.15s;
  }

  .settings-btn {
    top: 1rem;
    left: 1.5rem;
  }

  .settings-btn:hover {
    background-color: rgba(128, 128, 128, 0.15);
  }

  .header-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .settings-btn svg {
    width: 1.5rem;
    height: 1.5rem;
  }

  .cube-management-btn {
    top: 1rem;
    right: 1.5rem;
  }

  .cube-management-btn svg {
    width: 1.5rem;
    height: 1.5rem;
  }
</style>
 