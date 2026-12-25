/** Eases a number up to its value. Shows the final number at once when motion is reduced. */
export function useCountUp(target: () => number, duration = 900) {
  const shown = ref(target())
  let frame = 0
  function run(from: number) {
    cancelAnimationFrame(frame)
    const to = target()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return void (shown.value = to)
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration))
      shown.value = Math.round(from + (to - from) * (1 - (1 - t) ** 3))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  }
  onMounted(() => run(0))
  watch(target, () => run(shown.value))
  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return shown
}
