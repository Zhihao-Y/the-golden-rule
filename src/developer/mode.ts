import Phaser from 'phaser'
import { defaultConfig, directions, maxHealth, party, sliders, type Direction } from '../combat/config'
import { TrialSession, trials, type Trial, type TrialState } from '../combat/trials'
import { CombatEngine } from '../combat/engine'
import { resetStory, story } from '../engine/story'
import { characterColors } from '../engine/pixels'
import { BattleScene } from '../scenes/BattleScene'
import { checkpoints, isCheckpoint, prepareInterception, storyCheckpoint } from './story-checkpoints'
import { CombatSandboxScene, sandboxKey } from '../scenes/CombatSandboxScene'
import { mountMusicPreview } from './music-preview'
import { savedState, saveSetup, restoreSetup } from './trial-settings'
import './mode.css'

const portalKey = 'DeveloperPortal'

const destinations = {
  [portalKey]: 'Developer Portal',
  [sandboxKey]: 'Combat Sandbox',
  MainMenu: 'Title Screen',
  Selection: 'Golden Apple',
  Prologue: 'Prologue',
  Garden: 'Garden',
  Forest: 'Forest',
  Battle: 'Story battle',
}

function option(value: string, text: string) {
  return new Option(text, value)
}

export function mountDeveloperMode(game: Phaser.Game, parent: HTMLElement, resize: () => void, setPreview?: (open: boolean) => void) {
  story.preview = true
  const combat = new CombatEngine(defaultConfig())
  const session = new TrialSession(combat)
  let freeConfig = combat.config
  game.scene.add(portalKey, new Phaser.Scene(portalKey))
  game.scene.add(sandboxKey, new CombatSandboxScene(session))
  document.body.classList.add('developer-mode')
  const panel = document.createElement('aside')
  panel.className = 'combat-controls'
  panel.setAttribute('aria-label', 'Developer Mode')
  const heading = document.createElement('h1')
  heading.textContent = 'Developer Mode'
  panel.append(heading)
  const disposeMusic = mountMusicPreview(panel, setPreview)
  parent.after(panel)
  const observer = new ResizeObserver(resize)
  observer.observe(parent)

  const keyboard = game.input.keyboard
  game.canvas.tabIndex = 0
  game.canvas.addEventListener('pointerdown', () => game.canvas.focus({ preventScroll: true }))
  panel.addEventListener('focusin', () => {
    game.scene.getScenes(true).forEach(scene => scene.input.keyboard?.resetKeys())
    if (keyboard) keyboard.enabled = false
  })
  panel.addEventListener('focusout', event => {
    if (keyboard && !panel.contains(event.relatedTarget as Node | null)) keyboard.enabled = true
  })

  const focusGame = () => game.canvas.focus({ preventScroll: true })
  function jump(destination: string) {
    if (destination !== sandboxKey && destination !== portalKey) {
      resetStory()
      if (!['MainMenu', 'Selection'].includes(destination)) story.route = 'pink'
      if (destination === 'Forest' || destination === 'Battle') {
        Object.assign(story.flags, {
          talkedToWhite: true, talkedToGreen: true, talkedToViolet: true,
          partyAssembled: true, gardenExitOpen: true, firstEncounter: destination === 'Battle',
        })
      }
      if (destination === 'Battle') {
        for (const id of ['G00', 'P01-S00', 'P01-S01']) story.chapterEvents.add(id)
      }
    }
    start(destination)
  }

  function start(destination: string, data?: object) {
    for (const scene of game.scene.getScenes(true)) game.scene.stop(scene.sys.settings.key)
    game.scene.start(destination, data)
    portal.hidden = destination !== portalKey
    if (destination !== portalKey) focusGame()
  }

  function field(text: string, control: HTMLElement, target = panel) {
    const element = document.createElement('label')
    element.append(text, control)
    target.append(element)
  }

  function button(text: string, action: () => void, parent: HTMLElement) {
    const element = document.createElement('button')
    element.type = 'button'
    element.textContent = text
    element.addEventListener('click', action)
    parent.append(element)
    return element
  }

  function row(target = panel) {
    const element = document.createElement('div')
    element.className = 'control-actions'
    target.append(element)
    return element
  }

  const portal = document.createElement('section')
  portal.className = 'developer-portal'
  portal.setAttribute('aria-label', 'Developer Portal')
  const portalTitle = document.createElement('h2')
  portalTitle.textContent = 'Developer Portal'
  portal.append(portalTitle)
  const portalButtons = document.createElement('div')
  portalButtons.className = 'portal-buttons'
  portal.append(portalButtons)
  parent.append(portal)

  function openCombat(trial?: Trial, state?: TrialState) {
    if (!session.trial) freeConfig = combat.config
    try {
      state ??= savedState(localStorage, trial)
    } catch {
      // A blocked or invalid storage entry does not prevent playing the preset.
    }
    session.select(trial, state)
    if (!trial) combat.config = freeConfig
    try {
      restoreSetup(localStorage, session)
    } catch {
      // The controls remain available for correcting the saved setup.
    }
    sync.forEach(refresh => refresh())
    setupTrialControls()
    jump(sandboxKey)
  }

  for (const trial of trials) button(trial.id + ' — ' + trial.title.toUpperCase(), () => openCombat(trial), portalButtons)
  button('FREE SANDBOX', () => openCombat(), portalButtons)
  button('MAIN MENU', () => jump('MainMenu'), portalButtons)

  const storyButtons = document.createElement('div')
  storyButtons.className = 'portal-buttons story-checkpoints'
  const storyTitle = document.createElement('h3')
  storyTitle.textContent = 'Story checkpoints'
  portal.append(storyTitle, storyButtons)

  function openCheckpoint(id: keyof typeof checkpoints) {
    const { scene, data } = storyCheckpoint(id)
    start(scene, data)
  }
  for (const [id, title] of Object.entries(checkpoints)) {
    if (isCheckpoint(id)) button(title, () => openCheckpoint(id), storyButtons)
  }

  const scenes = document.createElement('select')
  for (const [key, name] of Object.entries(destinations)) scenes.add(option(key, name))
  field('Jump to scene', scenes)
  scenes.addEventListener('change', () => scenes.value === sandboxKey ? openCombat() : jump(scenes.value))

  const storyActions = row()
  const skip = button('Skip Fight / 跳过战斗', () => {
    const scene = game.scene.getScenes(true).find(active => active instanceof BattleScene)
    if (!(scene instanceof BattleScene) || (scene.trialNumber === 5 && scene.session.state !== 'friendly')) return
    if (scene.beforeRescue) {
      if (!scene.storyTrial.rescued) start('Battle', { prepare: prepareInterception })
    } else {
      scene.session.result = 'Victory'
      scene.completeVictory()
    }
    focusGame()
  }, storyActions)
  button('Return to Portal', () => jump(portalKey), storyActions)

  const battlePanel = document.createElement('div')
  battlePanel.className = 'battle-controls'
  panel.append(battlePanel)
  const actions = row(battlePanel)
  const pause = button('Pause', () => { combat.paused = !combat.paused; focusGame() }, actions)
  button('Reset hearts', () => {
    if (session.state === 'intervention') session.retry()
    else session.resetHearts()
    focusGame()
  }, actions)
  const restart = button('Retry', () => { session.retry(); focusGame() }, actions)
  button('Return to Portal', () => jump(portalKey), actions)
  const metrics = document.createElement('output')
  battlePanel.append(metrics)
  const trialControls = document.createElement('div')
  trialControls.className = 'trial-controls'
  battlePanel.append(trialControls)

  function setupTrialControls() {
    trialControls.replaceChildren()
    const trial = session.trial

    function numeric(text: string, value: number, min: number, max: number, change: (value: number) => void) {
      const input = document.createElement('input')
      input.type = 'number'
      input.min = String(min)
      input.max = String(max)
      input.value = String(value)
      input.addEventListener('change', () => {
        if (input.checkValidity() && Number.isFinite(input.valueAsNumber)) change(input.valueAsNumber)
      })
      field(text, input, trialControls)
      return input
    }

    if (trial) numeric('Duration (seconds)', session.duration, 3, 180, value => { session.duration = value })
    for (const { id } of party) {
      numeric(id.toUpperCase() + ' HP', session.hp[id], 0, maxHealth, value => session.setHp(id, value))
    }
    if (!trial) return
    if (trial.id === 'B03') {
      numeric('Shielding waves', session.shieldWaves, 1, 60, value => { session.shieldWaves = value })
      numeric('Shield lane offset (px)', session.shieldLaneOffset, -48, 90,
        value => { session.shieldLaneOffset = value })
    }

    if (trial.id === 'B04' || trial.id === 'B05') {
      const states: [TrialState, string][] = trial.id === 'B04'
        ? [['manual', 'A · Manual control'], ['intervention', 'B · White intervention'], ['release', 'C · Release control']]
        : [['hostile', 'A · Hostile'], ['friendly', 'B · Friendly']]
      const picker = document.createElement('select')
      for (const [key, name] of states) picker.add(option(key, name))
      picker.value = session.state
      picker.addEventListener('change', () => openCombat(trial, picker.value as TrialState))
      field('Battle state', picker, trialControls)
      if (trial.id === 'B04') button('Test WHITE intervention', () => {
        openCombat(trial, 'intervention')
        session.triggerIntervention()
      }, trialControls)
      else button(session.state === 'friendly' ? 'Switch to HOSTILE' : 'Switch to FRIENDLY', () =>
        openCombat(trial, session.state === 'friendly' ? 'hostile' : 'friendly'), trialControls)
    }
  }

  const sync: (() => void)[] = []
  for (const key of Object.keys(sliders) as (keyof typeof sliders)[]) {
    const { label, min, max, step } = sliders[key]
    const input = document.createElement('input')
    input.type = 'number'
    input.min = String(min)
    input.max = String(max)
    input.step = String(step)
    const syncValue = () => { input.value = String(combat.config[key]) }
    sync.push(syncValue)
    input.addEventListener('change', () => {
      if (input.checkValidity() && Number.isFinite(input.valueAsNumber)) combat.config[key] = input.valueAsNumber
      syncValue()
    })
    field(label, input, battlePanel)
  }

  const pattern = document.createElement('select')
  for (const [key, { label }] of Object.entries(directions)) pattern.add(option(key, label))
  pattern.addEventListener('change', () => { combat.config.direction = pattern.value as Direction })
  sync.push(() => { pattern.value = combat.config.direction })
  field('Bullet direction', pattern, battlePanel)

  const status = document.createElement('ul')
  status.className = 'heart-status'
  const gauges = party.map(({ id, hint }) => {
    const item = document.createElement('li')
    const health = document.createElement('span')
    health.style.color = '#' + characterColors[id].toString(16).padStart(6, '0')
    item.append(health)
    if (id !== 'pink') {
      const mode = document.createElement('select')
      mode.setAttribute('aria-label', id.toUpperCase() + ' control')
      mode.add(option('manual', 'Player'))
      mode.add(option('auto', 'Auto-dodge'))
      mode.addEventListener('change', () => { combat.config.auto[id] = mode.value === 'auto' })
      sync.push(() => { mode.value = combat.config.auto[id] ? 'auto' : 'manual' })
      item.append(mode)
    }
    status.append(item)
    return { read: (hp: number) => {
      const text = id.toUpperCase() + ' · ' + hint + ' · ' + hp + '/' + session.hp[id]
      if (health.textContent !== text) health.textContent = text
    } }
  })
  battlePanel.append(status)

  const debug = document.createElement('input')
  debug.type = 'checkbox'
  debug.addEventListener('change', () => { combat.config.debug = debug.checked })
  sync.push(() => { debug.checked = combat.config.debug })
  field('Show hitboxes and counters', debug, battlePanel)
  const counters = document.createElement('output')
  battlePanel.append(counters)

  const settings = row(battlePanel)
  const notice = document.createElement('output')
  notice.className = 'config-notice'
  notice.setAttribute('aria-live', 'polite')
  button('Save config', () => {
    try {
      saveSetup(localStorage, session)
      notice.textContent = 'Configuration saved.'
    } catch {
      notice.textContent = 'Could not save configuration.'
    }
  }, settings)
  button('Restore config', () => {
    try {
      const saved = restoreSetup(localStorage, session)
      if (saved) {
        session.retry()
        setupTrialControls()
        sync.forEach(refresh => refresh())
      }
      notice.textContent = saved ? 'Configuration restored.' : 'No saved configuration.'
    } catch {
      notice.textContent = 'Could not restore configuration.'
    }
  }, settings)
  battlePanel.append(notice)

  const exit = document.createElement('a')
  exit.href = location.pathname
  exit.textContent = 'Exit Developer Mode'
  panel.append(exit)
  sync.forEach(refresh => refresh())
  const checkpoint = new URLSearchParams(location.search).get('checkpoint')
  if (isCheckpoint(checkpoint)) openCheckpoint(checkpoint)
  else jump(portalKey)

  const refresh = () => {
    const current = game.scene.getScenes(true)[0]?.sys.settings.key
    if (current && scenes.value !== current) scenes.value = current
    const active = current === sandboxKey
    battlePanel.hidden = !active
    const formal = game.scene.getScenes(true).find(scene => scene instanceof BattleScene)
    storyActions.hidden = !formal
    skip.disabled = formal instanceof BattleScene && (formal.storyTrial.rescued ||
      formal.trialNumber === 5 && formal.session.state !== 'friendly')
    pause.disabled = Boolean(session.result)
    const retryText = session.trial ? 'Retry' : 'Restart combat'
    if (restart.textContent !== retryText) restart.textContent = retryText
    const intervention = session.state === 'intervention' ? ' · WHITE ' + session.intervention : ''
    const time = session.elapsed.toFixed(1) + ' / ' + (session.trial ? session.duration : '∞') + ' s'
    const phase = session.result ?? (combat.paused ? 'Paused' : 'Running')
    const summary = phase + ' · ' + time + ' · ' + combat.bullets.length + ' active / ' +
      combat.shots + ' fired · ' + combat.hits + ' hits' + intervention
    if (metrics.textContent !== summary) metrics.textContent = summary
    const pauseText = combat.paused ? 'Resume' : 'Pause'
    if (pause.textContent !== pauseText) pause.textContent = pauseText
    combat.hearts.forEach((heart, index) => gauges[index].read(heart.hp))
    const info = active && combat.config.debug ? 'Bullets ' + combat.bullets.length + ' · Hits ' + combat.hits : ''
    if (counters.textContent !== info) counters.textContent = info
  }
  game.events.on(Phaser.Core.Events.POST_STEP, refresh)
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    game.events.off(Phaser.Core.Events.POST_STEP, refresh)
    observer.disconnect()
    disposeMusic()
    panel.remove()
    portal.remove()
    document.body.classList.remove('developer-mode')
  })
}
