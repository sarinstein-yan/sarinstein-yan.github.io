// Run with node --test _tests/trajectory.test.mjs (Node 22+).
import assert from 'node:assert/strict'
import test from 'node:test'
import { gates, planet, trajectory, width, height } from '../assets/folio/trajectory.js'

const inside = (point, body) => Math.hypot(point.x - body.x, point.y - body.y) <= body.radius

for (const [index, gate] of gates.entries()) {
  test(`Flyby ${index + 1} is reachable at every sampled speed and gives useful aim hints`, () => {
    const outcomes = ['high', 'hit', 'low', 'impact']
    for (let x = 0; x <= 100; x++) {
      let hits = 0, last = 0
      for (let y = 0; y <= 100; y++) {
        const { points, result } = trajectory(gate, x / 100, y / 100)
        const end = points.at(-1)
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
