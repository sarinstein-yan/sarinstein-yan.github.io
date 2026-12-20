import { width, height, planet } from './trajectory.js'

const tau = 2 * Math.PI
const tile = 40, phases = 48, shapes = 6

// Two turns around the planet, three around the tube of the torus.
// Project the tilted trefoil onto the camera plane. Positive depth faces us.
export function placeRock(p, t) {
  const twist = 3 * t + 0.98
  const radius = 229 + 46 * Math.cos(twist) + p.radial
  const x = radius * Math.cos(2 * t)
  const y = radius * Math.sin(2 * t)
  const z = 50 * Math.sin(twist) + p.normal
  p.x = x
  p.y = y * 0.28 - z * 0.96
  p.depth = y * 0.96 + z * 0.28
}

// Cache lit views of irregular polyhedra so the larger rocks can tumble
// without constructing and shading their facets on every animation frame.
function rockAtlas(random) {
  const atlas = document.createElement('canvas')
  atlas.width = tile * phases
  atlas.height = tile * shapes
  const ctx = atlas.getContext('2d')
  const shades = ['#343353','#504d75','#736d98','#928bb5','#bfb7df','#dcd9f8','#f7f3ff']
  for (let k = 0; k < shapes; k++) {
    const verts = [[0,-0.74,0],[0,0.75,0]], faces = []
    for (let i = 0; i < 10; i++) {
      const a = i * tau / 10, r = 0.62 + random() * 0.32
      verts.push([r * Math.cos(a), (i % 2 ? 1 : -1) * (0.15 + random() * 0.37), r * Math.sin(a)])
      const u = 2 + i, v = 2 + (i + 1) % 10, w = 2 + (i + 2) % 10
      if (i % 2) faces.push([1,w,u], [u,w,v])
      else faces.push([0,u,w], [w,u,v])
    }
    for (let j = 0; j < phases; j++) {
      const t = tau * j / phases, c = Math.cos(t), s = Math.sin(t)
      const points = verts.map(([x,y,z]) => {
        const u = c * x + s * z
        return [0.8 * u - 0.6 * y, 0.6 * u + 0.8 * y, c * z - s * x]
      })
      ctx.setTransform(tile / 2,0,0,tile / 2,tile * (j + 0.5),tile * (k + 0.5))
      for (const [a,b,d] of faces) {
        const A = points[a], B = points[b], D = points[d]
        const [x,y,z] = B.map((v,i) => v - A[i])
        const [u,v,w] = D.map((n,i) => n - A[i])
        const nx = y*w - z*v, ny = z*u - x*w, nz = x*v - y*u
        if (nz <= 0) continue
        const light = (-0.56*nx - 0.71*ny + 0.42*nz) / Math.hypot(nx,ny,nz)
        ctx.fillStyle = ctx.strokeStyle = shades[Math.max(0,Math.round(1 + 5 * light))]
        ctx.lineWidth = 0.03
        ctx.beginPath()
        ctx.moveTo(A[0], A[1])
        ctx.lineTo(B[0], B[1])
        ctx.lineTo(D[0], D[1])
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      }
    }
  }
  return atlas
}

export function createBelt(guide) {
  const layer = guide.cloneNode(false)
  guide.before(layer)
  const ctx = layer.getContext('2d')
  // Keep the composition stable across repaints, resizes and language changes.
  let seed = 4291
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const atlas = rockAtlas(random)
  const rocks = []
  function scatter(count, size, spread) {
    for (let i = 0; i < count; i++) {
      rocks.push({
        phase: tau * (i + random()) / count,
        radial: (random() - random()) * spread,
        normal: (random() - random()) * spread,
        size: size * (0.53 + 0.47 * random()),
        shape: Math.floor(random() * shapes),
        spin: 0.035 + random() * 0.07,
        shade: 0.72 + random() * 0.28
      })
    }
  }
  scatter(53, 15.5, 20)
  scatter(276, 7.3, 11)
  scatter(520, 3.5, 8)
  scatter(640, 1.8, 23)

  return function paint(seconds, scale, dark) {
    if (layer.width !== guide.width || layer.height !== guide.height) {
      layer.width = guide.width
      layer.height = guide.height
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.translate(planet.x, planet.y)
    ctx.rotate(-0.32)
    for (const p of rocks) placeRock(p, p.phase + seconds * tau / 94)
    rocks.sort((a,b) => a.depth - b.depth)
    // Mask only the far side. The flight guide has its own layer above both.
    ctx.save()
    ctx.beginPath()
    ctx.rect(-width, -height, width * 2, height * 2)
    ctx.moveTo(planet.radius, 0)
    ctx.arc(0, 0, planet.radius, 0, tau)
    ctx.clip('evenodd')
    let behind = true
    ctx.fillStyle = dark ? '#c9c7ef' : '#574b89'
    for (const p of rocks) {
      if (behind && p.depth >= 0) {
        ctx.restore()
        behind = false
        ctx.fillStyle = dark ? '#e4deff' : '#756bad'
      }
      const depth = p.depth / 300
      const size = p.size * (1 + 0.27 * depth)
      const x = p.x - size / 2, y = p.y - size / 2
      ctx.globalAlpha = p.shade * (0.76 + 0.24 * depth)
      if (p.size < 2.2) {
        ctx.fillRect(x, y, size, size)
      } else {
        const phase = Math.floor((seconds * p.spin + p.phase) * phases) % phases
        ctx.drawImage(atlas, phase * tile, p.shape * tile, tile, tile, x, y, size, size)
      }
    }
    ctx.globalAlpha = 1
  }
}
