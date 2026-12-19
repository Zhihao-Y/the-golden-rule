import catalog from '../../music/catalog.json'
import revision from '../../music/tree-revision.json'
import mystery from '../../music/mystery-catalog.json'
import mysteryFlow from '../../music/mystery-flow-catalog.json'

type Track = typeof catalog[number]
type Stem = { buffer: AudioBuffer; gain: GainNode; muted: boolean; solo: boolean }
const original = catalog.find(track => track.id === revision.source)!
const tracks = [
  { ...original, title: 'The Golden Tree — V1 (Original)' },
  ...Object.entries(revision.variants).map(([id, { title }]) => ({ ...original, id, title })),
  mystery,
  mysteryFlow,
  ...catalog.filter(track => track !== original),
]

class Player {
  loop = true
  stems: Stem[] = []
  private context?: AudioContext
  private master?: GainNode
  private volume = 0.7
  private nodes: AudioBufferSourceNode[] = []
  private loading?: AbortController
  private loaded?: Track
  private offset = 0
  private start = 0
  private length = 0

  get position() {
    const elapsed = this.nodes.length ? Math.max(0, this.context!.currentTime - this.start) : 0
    const seconds = this.offset + elapsed
    return this.loop && this.length ? seconds % this.length : Math.min(seconds, this.length)
  }

  setLoop(value: boolean) {
    if (value === this.loop) return
    this.offset = this.position
    if (this.nodes.length) this.start = Math.max(this.start, this.context!.currentTime)
    this.loop = value
    for (const node of this.nodes) node.loop = value
  }

  setVolume(value: number) {
    this.volume = value
    this.master?.gain.setTargetAtTime(value, this.context!.currentTime, 0.02)
  }

  balance() {
    const solo = this.stems.some(stem => stem.solo)
    for (const stem of this.stems) {
      const audible = !stem.muted && (!solo || stem.solo)
      stem.gain.gain.setTargetAtTime(Number(audible), this.context!.currentTime, 0.012)
    }
  }

  pause() {
    this.offset = this.position
    this.loading?.abort()
    this.loading = undefined
    const nodes = this.nodes
    this.nodes = []
    for (const node of nodes) {
      node.onended = null
      node.stop()
      node.disconnect()
    }
  }

  stop() {
    this.pause()
    this.offset = 0
  }

  unload() {
    this.stop()
    for (const stem of this.stems) stem.gain.disconnect()
    this.stems = []
    this.loaded = undefined
    this.length = 0
  }

  async play(track: Track, onLoad: () => void, onEnd: () => void) {
    if (this.nodes.length || this.loading) return
    const context = this.context ??= new AudioContext()
    if (!this.master) {
      this.master = context.createGain()
      this.master.gain.value = this.volume
      this.master.connect(context.destination)
    }
    const load = new AbortController()
    this.loading = load
    try {
      await context.resume()
      if (load.signal.aborted) return
      if (track !== this.loaded) {
        const buffers = await Promise.all(track.stems.map(async name => {
          const path = 'music/exports/' + track.id + '/' + name + '.wav'
          const response = await fetch(new URL(path, document.baseURI), { signal: load.signal })
          if (!response.ok) throw new Error('Unable to load ' + name + '.wav')
          return context.decodeAudioData(await response.arrayBuffer())
        }))
        if (load.signal.aborted) return
        const first = buffers[0]
        if (buffers.some(buffer => buffer.length !== first.length)) throw new Error('Audio stems have different lengths.')
        this.stems = buffers.map(buffer => {
          const gain = context.createGain()
          gain.connect(this.master!)
          return { buffer, gain, muted: false, solo: false }
        })
        this.loaded = track
        this.length = first.duration
        onLoad()
      }
      if (this.offset >= this.length) this.offset = 0
      this.start = context.currentTime + 0.04
      this.nodes = this.stems.map(stem => {
        const node = context.createBufferSource()
        node.buffer = stem.buffer
        node.loop = this.loop
        node.connect(stem.gain)
        node.start(this.start, this.offset)
        return node
      })
      const first = this.nodes[0]
      first.onended = () => {
        if (this.nodes[0] !== first) return
        for (const node of this.nodes) node.disconnect()
        this.nodes = []
        this.offset = this.loop ? 0 : this.length
        onEnd()
      }
    } catch (error) {
      if (load.signal.aborted) return
      load.abort()
      throw error
    } finally {
      if (this.loading === load) this.loading = undefined
    }
  }

  dispose() {
    this.unload()
    void this.context?.close()
  }
}

export function mountMusicPreview(panel: HTMLElement, setPreview?: (open: boolean) => void) {
  const player = new Player()
  const section = document.createElement('details')
  section.className = 'music-preview'
  const summary = document.createElement('summary')
  summary.textContent = 'Music Preview'
  const picker = document.createElement('select')
  picker.setAttribute('aria-label', 'Soundtrack')
  for (const track of tracks) picker.add(new Option(track.title, track.id))
  const metadata = document.createElement('p')
  const actions = document.createElement('div')
  actions.className = 'control-actions'
  const progress = document.createElement('progress')
  progress.setAttribute('aria-label', 'Playback progress')
  const elapsed = document.createElement('span')
  const status = document.createElement('output')
  status.setAttribute('aria-live', 'polite')
  const mixer = document.createElement('fieldset')
  mixer.hidden = true

  function button(parent: HTMLElement, text: string, click: () => void) {
    const element = document.createElement('button')
    element.type = 'button'
    element.textContent = text
    element.addEventListener('click', click)
    parent.append(element)
    return element
  }

  function label(text: string, element: HTMLElement) {
    const field = document.createElement('label')
    field.append(text, element)
    return field
  }

  let track = tracks[0]
  let action = 0

  function updateTrack() {
    metadata.textContent = track.mode + ' · ' + track.meter + ' · ' + track.bpm +
      ' BPM (' + track.tempoUnit + ') · ' + track.durationSeconds.toFixed(2) + ' s'
    progress.max = track.durationSeconds
  }

  function showStems() {
    const legend = document.createElement('legend')
    legend.textContent = 'Stems'
    mixer.replaceChildren(legend)
    player.stems.forEach((stem, index) => {
      const row = document.createElement('div')
      row.className = 'music-stem'
      const name = track.stems[index].replaceAll('-', ' ')
      const caption = document.createElement('span')
      caption.textContent = name
      row.append(caption)
      for (const key of ['muted', 'solo'] as const) {
        const text = key === 'muted' ? 'Mute' : 'Solo'
        const toggle = button(row, text, () => {
          stem[key] = !stem[key]
          toggle.setAttribute('aria-pressed', String(stem[key]))
          player.balance()
        })
        toggle.setAttribute('aria-label', text + ' ' + name)
        toggle.setAttribute('aria-pressed', 'false')
      }
      mixer.append(row)
    })
    mixer.hidden = false
  }

  async function play() {
    const current = ++action
    status.textContent = 'Loading audio…'
    try {
      await player.play(track, showStems, () => { status.textContent = 'Finished.' })
      if (action === current) status.textContent = ''
    } catch (error) {
      if (action === current) status.textContent = error instanceof Error ? error.message : 'Audio could not start.'
    }
  }

  button(actions, 'Play', () => { void play() })
  button(actions, 'Pause', () => { action++; player.pause(); status.textContent = 'Paused.' })
  button(actions, 'Stop', () => { action++; player.stop(); status.textContent = 'Stopped.' })
  button(actions, 'Restart', () => { player.stop(); void play() })

  const loop = document.createElement('input')
  loop.type = 'checkbox'
  loop.checked = true
  loop.addEventListener('change', () => player.setLoop(loop.checked))
  const volume = document.createElement('input')
  volume.type = 'range'
  volume.min = '0'
  volume.max = '100'
  volume.value = '70'
  volume.addEventListener('input', () => player.setVolume(volume.valueAsNumber / 100))

  picker.addEventListener('change', () => {
    const next = tracks.find(item => item.id === picker.value)
    if (!next || next === track) return
    action++
    player.unload()
    track = next
    mixer.hidden = true
    status.textContent = ''
    updateTrack()
  })
  section.append(summary, picker, metadata, actions, label('Loop', loop), label('Master volume', volume),
    progress, elapsed, status, mixer)
  panel.append(section)
  updateTrack()
  function updatePosition() {
    const position = player.position
    progress.value = position
    const value = position.toFixed(1) + ' / ' + track.durationSeconds.toFixed(1) + ' s'
    if (elapsed.textContent !== value) elapsed.textContent = value
  }
  updatePosition()
  section.addEventListener('toggle', () => {
    if (!section.open) {
      action++
      player.stop()
      status.textContent = ''
    }
    setPreview?.(section.open)
  })
  const timer = window.setInterval(updatePosition, 100)
  return () => {
    window.clearInterval(timer)
    player.dispose()
    setPreview?.(false)
  }
}
