// Run with node --test _tests/trajectory.test.mjs (Node 22+).
import assert from 'node:assert/strict'
import test from 'node:test'
import { gates, planet, trajectory, previewStep, width, height } from '../assets/folio/trajectory.js'
import { placeRock } from '../assets/folio/belt.js'

const inside = (point, body) => Math.hypot(point.x - body.x, point.y - body.y) <= body.radius

test('The belt closes outside the planet and passes both behind and in front of it', () => {
  const p = { radial: 0, normal: 0 }
  placeRock(p, 0)
  const start = { ...p }
  const sides = new Set()
  for (let step = 1; step <= 720; step++) {
    placeRock(p, step * Math.PI / 360)
    assert.ok(Math.hypot(p.x, p.y, p.depth) > planet.radius)
    if (Math.hypot(p.x, p.y) < planet.radius) sides.add(Math.sign(p.depth))
  }
  assert.deepEqual(sides, new Set([-1, 1]))
  assert.ok(Math.hypot(p.x - start.x, p.y - start.y, p.depth - start.depth) < 1e-9)
})

for (const [index, gate] of gates.entries()) {
  test(`Flyby ${index + 1} is reachable at every sampled speed and gives useful aim hints`, () => {
    const outcomes = ['high', 'hit', 'low', 'impact']
    for (let x = 0; x <= 100; x++) {
      let hits = 0, last = 0, previousTip
      for (let y = 0; y <= 100; y++) {
        const { points, result } = trajectory(gate, x / 100, y / 100)
        const end = points.at(-1)
        // Moving 1% vertically must also move the guide by at most 1% of
        // the board height, even as the orbit changes from a pass to a hit.
        const tip = points[previewStep(points, gate.preview)]
        assert.ok(!inside(tip, planet))
        if (previousTip) {
          assert.ok(Math.hypot(tip.x - previousTip.x, tip.y - previousTip.y) <= height / 100,
            `guide jumped at ${x},${y}`)
        }
        previousTip = tip
        // As the pointer moves down, the suggested correction must not reverse.
        assert.ok(outcomes.indexOf(result) >= last, `inconsistent hint at ${x},${y}`)
        last = outcomes.indexOf(result)
        if (result === 'hit') {
          hits++
          assert.ok(inside(end, gate))
          assert.ok(points.every(p => !inside(p, planet)))
        } else if (result === 'impact') {
          assert.ok(inside(end, planet))
        } else {
          assert.ok(end.x < 0 || end.x > width || end.y < 0 || end.y > height)
        }
      }
      assert.ok(hits >= 3, `too narrow for a 2.5% keyboard step at speed ${x}%`)
    }
  })
}
