/**
 * Fly layers out from their current poses. Offsets are measured in parent units.
 * Returns a reset function for replay, interruption, or script disposal.
 */
export function playFanOut(ctx, items, durationMs = 460) {
  if (!Number.isFinite(durationMs) || durationMs <= 0 || !items.length) {
    throw new RangeError('Expected moving items and a positive duration');
  }
  const ids = new Set();
  const targets = items.map(({ id, dx, dy }) => {
    if (!id || ids.has(id) || !Number.isFinite(dx) || !Number.isFinite(dy)) {
      throw new TypeError('Each item needs a distinct node and finite offsets');
    }
    ids.add(id);
    const node = ctx.node(id);
    const pose = ctx.probe(id);
    if (!node || !pose?.transform) throw new Error('Missing motion target ' + id);
    return { node, transform: { ...pose.transform }, opacity: pose.opacity ?? 1, visible: pose.visible ?? true, dx, dy };
  });
  const start = performance.now();
  let reset = false;
  const stop = ctx.onUpdate(() => {
    const t = Math.min(1, (performance.now() - start) / durationMs);
    const phase = 1 - (1 - t) ** 3;
    for (const { node, transform, opacity, dx, dy } of targets) {
      node.set('TransformCpt.transform', {
        ...transform, m02: transform.m02 + dx * phase, m12: transform.m12 + dy * phase,
      });
      node.setOpacity(opacity * (1 - phase));
      if (t === 1) node.setVisible(false);
    }
    if (t === 1) stop();
  });
  return () => {
    if (reset) return;
    reset = true;
    stop();
    for (const { node, transform, opacity, visible } of targets) {
      node.set('TransformCpt.transform', transform);
      node.setOpacity(opacity);
      node.setVisible(visible);
    }
  };
}
