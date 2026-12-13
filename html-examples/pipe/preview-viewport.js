// Fit every flow frame, including rotated branches outside the network frame.
export function attachPipePreview(element, flowRootIds) {
  const instance = element.instance;
  const app = element.app;
  // Each flow is the component root or a direct child of the network. The
  // child probes can be absent on reconnect, so use the authored transforms.
  const corners = flowRootIds.flatMap(id => {
    const node = instance.scene.get(id);
    const { size, localTransform: m } = node.design().geometry;
    const points = [[0, 0], [size.width, 0], [0, size.height], [size.width, size.height]];
    if (node.id === instance.root.id) return points;
    return points.map(([x, y]) => [m.m00*x + m.m01*y + m.m02, m.m10*x + m.m11*y + m.m12]);
  });
  let frame = 0;
  let disposed = false;

  function fit() {
    frame = 0;
    if (disposed || !element.isConnected || element.instance !== instance) return;
    const root = app.getNodeProbeSnapshot(instance.root.id)?.worldTransform;
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!root || !width || !height) return;
    // The exported frames include padding around their strokes and arrowheads.
    const xs = corners.map(([x, y]) => root.m00*x + root.m01*y + root.m02);
    const ys = corners.map(([x, y]) => root.m10*x + root.m11*y + root.m12);
    const left = Math.min(...xs), right = Math.max(...xs);
    const top = Math.min(...ys), bottom = Math.max(...ys);
    const gutter = 10;
    const zoom = Math.min((width - gutter * 2) / (right - left), (height - gutter * 2) / (bottom - top));
    if (!Number.isFinite(zoom) || zoom <= 0) return;
    app.setCamera({
      zoom,
      rotation: 0,
      positionX: (left + right) * zoom / 2 - width / 2,
      positionY: (top + bottom) * zoom / 2 - height / 2,
    });
  }

  // Apply after the export's own ResizeObserver has updated its canvas size.
  // Recompute from original bounds every time, never from the previous zoom.
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  };
  const observer = new ResizeObserver(schedule);
  observer.observe(element);
  fit();
  schedule();
  return () => {
    disposed = true;
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
