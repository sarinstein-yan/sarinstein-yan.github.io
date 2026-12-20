// World coordinates are independent of canvas resolution.
export const planet = { x: 450, y: 292, radius: 154 }
export const origin = { x: 64, y: 531 }
export const width = 832, height = 600
// Each successive flyby uses a slower launch window for a tighter turn.
export const gates = [
  { x: 735, y: 70,  radius: 23, speed: [0.82, 1.04], angle: [74, 53], preview: 172 },
  { x: 760, y: 176, radius: 22, speed: [0.67, 0.80], angle: [84.5, 59.5], preview: 210 },
  { x: 755, y: 300, radius: 20, speed: [0.55, 0.62], angle: [95, 73], preview: 260 }
]

const dt = 2, mu = 130
const lerp = ([a, b], t) => a + (b - a) * t
export const clamp = t => Math.max(0, Math.min(1, t))

// A grazing pass can be hundreds of steps longer than a collision. Preview
// a fixed time into the flight, keeping the marker just shy of an impact.
export function previewStep(points, horizon) {
  return Math.min(Math.round(horizon), points.length - 10)
}

export function trajectory(gate, horizontal, vertical) {
  const angle = lerp(gate.angle, vertical) * Math.PI / 180
  const speed = lerp(gate.speed, horizontal)
  let vx = speed * Math.cos(angle), vy = -speed * Math.sin(angle)
  let { x, y } = origin
  const points = [origin]
  let closest = Infinity, result = 'high'

  // Leapfrog integration of a = -GM r / |r|^3. Use identical samples for
  // aiming, collision detection and playback, regardless of frame rate.
  for (let step = 0; step < 900; step++) {
    const dx = planet.x - x, dy = planet.y - y
    const pull = mu * (step ? dt : dt / 2) / (dx * dx + dy * dy) ** 1.5
    vx += dx * pull
    vy += dy * pull
    x += vx * dt
    y += vy * dt
    points.push({ x, y })
    if (Math.hypot(x - planet.x, y - planet.y) <= planet.radius) {
      result = 'impact'
      break
    }
    // Follow a successful pass to its closest approach, not just the rim.
    const distance = Math.hypot(x - gate.x, y - gate.y)
    if (result === 'hit' && distance > closest) {
      points.pop()
      break
    }
    if (distance < closest) {
      closest = distance
      result = distance <= gate.radius ? 'hit' : (y < gate.y ? 'high' : 'low')
    }
    if (x < 0 || x > width || y < 0 || y > height) break
  }
  return { points, result }
}
