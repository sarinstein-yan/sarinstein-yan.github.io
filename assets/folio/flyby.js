import { width, height, gates, planet, clamp, trajectory, previewStep } from './trajectory.js'
import { createBelt } from './belt.js'

const zone = document.querySelector('.flight-zone')
const figure = zone.querySelector('.flyby')
const launch = zone.querySelector('#launch')
const restart = zone.querySelector('#restart')
const canvas = launch.querySelector('canvas')
const ctx = canvas.getContext('2d')
const paintBelt = createBelt(canvas)
const status = zone.querySelector('[role=status]')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
// Aiming needs a hovering pointer. Touch screens only get the animated picture.
const playable = matchMedia('(hover: hover) and (pointer: fine)')
const zh = document.documentElement.lang.startsWith('zh')
const t = (en, cn) => zh ? cn : en
const prompts = {
  mouse: t('Move to aim · Click to launch', '移动瞄准 · 点击发射'),
  touch: t('Tap to launch through the ring', '轻点发射，试着穿过金环'),
  keys: t('Arrows to aim · Space to launch', '方向键瞄准 · 空格键发射'),
  flying: t('In flight', '飞行中'),
  impact: t('Planet hit · Aim higher', '撞上星球了，再瞄高些'),
  high: t('Too high · Aim lower', '飞高了，再瞄低些'),
  low: t('Too low · Aim higher', '飞低了，再瞄高些'),
  hit: t('Through the ring!', '穿过金环！'),
  won: t('All three rings! Play again', '三个金环全部命中！再来一局')
}

let level = 0, mode = 'idle', aim = { x: 0.65, y: 0.35 }
let input = 'mouse'
let path, previous, colors, scale, pointer, pointSize
let visible = false, frame = 0, elapsed = 0, lastTime = 0
let beltTime = 0, nextBelt = 0, needsDraw = false
const demoAim = { x: 0.82, y: 0.505 }
const demo = trajectory(gates[0], demoAim.x, demoAim.y)
const idleView = { ...demoAim, end: Math.floor(demo.points.length * 0.74) }
let view = idleView, transition
const msPerStep = 3.4
const busy = () => mode === 'flying' || mode === 'hit'

function tell(message) {
  const score = level || busy() ? ' · ' + (level + 1) + '/' + gates.length : ''
  const line = prompts[message] + (message === 'won' ? '' : score)
  if (status.textContent !== line) status.textContent = line
}

function readColors() {
  const style = getComputedStyle(zone)
  const color = name => style.getPropertyValue('--' + name).trim()
  const dark = document.documentElement.dataset.theme === 'dark'
  colors = { track: color('mark'), gate: color('ring'), ghost: color('muted'),
    core: dark ? '#f3ffff' : color('accent'), dark }
  if (scale) paintBelt(beltTime / 1000, scale, dark)
  draw()
}

// All positions, including the hit test, use the same 832 × 600 world.
function resize() {
  scale = canvas.clientWidth * Math.min(3, devicePixelRatio) / width
  pointSize = Math.max(1, Math.min(1.45, 495 / canvas.clientWidth))
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  paintBelt(beltTime / 1000, scale, colors.dark)
  draw()
}

function dot(p, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
  ctx.fill()
}

function ring(gate, success) {
  const { x, y, radius } = gate
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = success ? colors.track : colors.gate
  ctx.lineWidth = 2.35 * pointSize
  ctx.shadowColor = ctx.strokeStyle
  ctx.shadowBlur = colors.dark ? 14 * scale : 0
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  for (let i = 0; i < 4; i++) {
    ctx.moveTo(radius - 4, 0)
    ctx.lineTo(radius + 11, 0)
    ctx.rotate(Math.PI / 2)
  }
  ctx.stroke()
  ctx.lineWidth = 1.25
  if (colors.dark) ctx.stroke()
  if (success && !reduced.matches && mode === 'hit') {
    ctx.globalAlpha = 1 - clamp(elapsed / 760)
    ctx.beginPath()
    ctx.arc(0, 0, radius + elapsed * 0.055, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function trace(points, end, ghost = false) {
  ctx.save()
  const tail = ctx.createLinearGradient(points[0].x, 0, Math.max(150, points[end].x), 0)
  tail.addColorStop(0, colors.track + '25')
  tail.addColorStop(0.34, colors.track)
  tail.addColorStop(1, colors.core)
  ctx.strokeStyle = ghost ? colors.ghost : tail
  ctx.lineWidth = (ghost ? 1.9 : 2.35) * pointSize
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (ghost) {
    ctx.globalAlpha = 0.45
    ctx.setLineDash([5, 7])
  } else {
    ctx.shadowColor = colors.track
    ctx.shadowBlur = colors.dark ? 11 * scale : 0
  }
  ctx.beginPath()
  for (let i = 0; i <= end; i++) ctx.lineTo(points[i].x, points[i].y)
  ctx.stroke()
  if (!ghost) {
    const probe = points[end]
    if (probe.x > 0 && probe.y > 0 && probe.x < width && probe.y < height) {
      dot(probe, 7.3 * pointSize, colors.track)
      dot(probe, 6.2 * pointSize, colors.core)
    }
    // Only show the next short part of the calculated path.
    for (let i = end + 11; i < Math.min(points.length, end + 89); i += 11) {
      ctx.globalAlpha = 1 - (i - end) / 126
      dot(points[i], 2.2 * pointSize, colors.track)
    }
  }
  ctx.restore()
}

function smooth(t) {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}

// Blend launch parameters, so the guide is a real trajectory on every frame.
function preview(now) {
  const gate = gates[level]
  let { x, y } = aim, end = gate.preview
  if (transition) {
    const { from, start } = transition
    const entering = from.end > gate.preview
    const t = reduced.matches ? 1 : clamp((now - start) / (entering ? 260 : 140))
    // Pull the long demo back before steering through the grazing angle.
    const mix = entering ? smooth((t - 0.3) / 0.7) : smooth(t)
    x = from.x + (x - from.x) * mix
    y = from.y + (y - from.y) * mix
    end = from.end + (end - from.end) * smooth(entering ? t / 0.67 : t)
    if (t === 1) transition = null
  }
  const { points } = trajectory(gate, x, y)
  view = { x, y, end: previewStep(points, end) }
  trace(points, view.end)
}

function draw(now = performance.now()) {
  if (!scale || !colors) return
  ctx.clearRect(0, 0, width, height)
  const success = mode === 'hit' || mode === 'won'
  if (previous) trace(previous, previous.length - 1, true)
  if (mode === 'idle') {
    trace(demo.points, idleView.end)
  } else if (mode === 'aim') {
    preview(now)
  } else {
    const points = path.points
    let end = points.length - 1
    if (mode === 'flying') end = Math.min(end, Math.floor(elapsed / msPerStep))
    trace(points, end)
  }
  ring(gates[level], success)
}

// Pause the simulation clock when the hero or tab leaves view.
function schedule() {
  if (visible && !document.hidden && !frame) frame = requestAnimationFrame(tick)
}
function tick(now) {
  frame = 0
  const dt = lastTime ? Math.min(50, now - lastTime) : 0
  lastTime = now
  // The decorative layer runs at 30 Hz. Input and flight keep the display rate.
  if (!reduced.matches) {
    beltTime += dt
    if (beltTime + 0.5 >= nextBelt) {
      paintBelt(beltTime / 1000, scale, colors.dark)
      nextBelt += 1000 / 30
    }
    schedule()
  }
  if (!needsDraw && !busy() && !transition) return
  needsDraw = false
  elapsed += dt
  if (mode === 'flying' && (reduced.matches || elapsed >= (path.points.length - 1) * msPerStep)) {
    elapsed = 0
    if (path.result === 'hit') {
      mode = level + 1 === gates.length ? 'won' : 'hit'
      tell(mode)
    } else {
      mode = 'miss'
      tell(path.result)
    }
  } else if (mode === 'hit' && elapsed >= 820) {
    level++
    previous = null
    mode = 'aim'
    tell(input)
  }
  draw(now)
  if (busy() || transition) schedule()
}
function pause() {
  cancelAnimationFrame(frame)
  frame = lastTime = 0
}
function visibility() {
  if (!visible || document.hidden) pause()
  else schedule()
}

function reset() {
  level = elapsed = 0
  mode = 'idle'
  view = idleView
  transition = null
  previous = null
  aim = { x: 0.65, y: 0.35 }
  tell(input)
  draw()
}

function setPlayable() {
  const game = playable.matches
  figure.inert = launch.disabled = !game
  status.closest('figcaption').hidden = !game
  zone.classList.toggle('ready', visible && game)
  reset()
}

function aimAt(x, y, hover = false) {
  const target = { x: clamp(x), y: clamp(y) }
  // Keep fine adjustments direct. A jump across a link or into the board
  // from elsewhere should pick up from the last visible guide.
  if (!hover || reduced.matches) transition = null
  else if (mode === 'idle' || Math.hypot(target.x - aim.x, target.y - aim.y) > 0.16) {
    transition = { from: view, start: performance.now() }
  }
  if (mode === 'miss') previous = path.points
  if (!previous) tell(input)
  mode = 'aim'
  aim = target
  needsDraw = true
  schedule()
}

function aimPointer(e, hover) {
  // Blank space across the hero controls speed. The board spans the angle range.
  const bounds = zone.getBoundingClientRect()
  const rect = launch.getBoundingClientRect()
  aimAt((e.clientX - bounds.left) / bounds.width, (e.clientY - rect.top) / rect.height, hover)
}

function launchable(e) {
  return playable.matches && visible && !busy() && !e.target.closest('a, h1, p, .eyebrow, figcaption, button:not(#launch)')
}

zone.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || e.buttons || !launchable(e) || mode === 'won') return
  input = 'mouse'
  aimPointer(e, true)
})
zone.addEventListener('pointerdown', e => {
  input = e.pointerType === 'mouse' ? 'mouse' : 'touch'
  pointer = e.isPrimary && e.button === 0 && launchable(e) ? e : null
})
zone.addEventListener('pointercancel', () => { pointer = null })
zone.addEventListener('click', e => {
  if (!launchable(e) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
  if (e.detail) {
    // A drag, a scroll or a text selection must never fire a probe.
    if (!pointer || Math.hypot(e.clientX - pointer.clientX, e.clientY - pointer.clientY) > 9 ||
        !window.getSelection().isCollapsed) return
    pointer = null
    if (mode !== 'won') aimPointer(e)
  } else {
    if (e.target !== launch) return
    input = 'keys'
  }
  if (mode === 'won') return reset()
  if (mode === 'miss') previous = path.points
  transition = null
  path = trajectory(gates[level], aim.x, aim.y)
  mode = 'flying'
  elapsed = lastTime = 0
  tell('flying')
  schedule()
})

launch.addEventListener('keydown', e => {
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const dir = arrows[e.key]
  if (!dir || e.altKey || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  if (busy() || mode === 'won') return
  input = 'keys'
  aimAt(aim.x + dir[0] * 0.04, aim.y + dir[1] * 0.025)
})
launch.addEventListener('focus', () => {
  if (!launch.matches(':focus-visible')) return
  input = 'keys'
  if (mode === 'idle' || mode === 'aim') aimAt(aim.x, aim.y)
})
restart.addEventListener('click', reset)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && visible && playable.matches) {
    if (document.activeElement === launch) input = 'keys'
    reset()
  }
})
document.addEventListener('themechange', readColors)
document.addEventListener('visibilitychange', visibility)
reduced.addEventListener('change', visibility)
playable.addEventListener('change', setPlayable)
new IntersectionObserver(([entry]) => {
  visible = entry.intersectionRatio >= 0.35
  zone.classList.toggle('ready', visible && playable.matches)
  visibility()
}, { threshold: 0.35 }).observe(launch)
new ResizeObserver(resize).observe(launch)

// The visible globe fills 94% of the square image, with transparent margins.
const globe = launch.querySelector('img')
globe.style.left = planet.x / width * 100 + '%'
globe.style.top = planet.y / height * 100 + '%'
globe.style.width = 2 * planet.radius / (width * 0.94) * 100 + '%'
readColors()
resize()
setPlayable()
