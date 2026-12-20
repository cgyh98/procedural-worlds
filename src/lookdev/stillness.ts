// The calm / disturbed switch (key H). Every diorama reads `stillness.hold` each frame
// and eases its own "awake" value towards it, so the subject glides to a stop and the
// light it left decays by itself: the test of "nothing glows unless you disturb it".
// A plain object, not React state: it is read every frame.
export const stillness = { hold: false }

/** Ease an awake value (1 moving … 0 held still). */
export const easeAwake = (awake: number, dt: number) => {
  const target = stillness.hold ? 0 : 1
  const next = awake + (target - awake) * (1 - Math.exp(-2.5 * dt))
  return Math.abs(target - next) < 0.002 ? target : next
}
