import { defineNodeScript } from '/vendor/flamo-runtime/index.js';

// Consume the existing managed behavior's startup color; do not own its animation.
export default defineNodeScript({
  setup(_props, ctx) {
    const initialState = ctx.behavior('hmi.pipe-flow')?.binding.options?.initialState;
    if (!initialState || typeof initialState !== 'object' || !('color' in initialState)) return;
    const color = initialState.color;
    if (typeof color !== 'string') return;
    let disposed = false;
    ctx.dispose(() => { disposed = true; });
    // The managed script remains first in the node's script list.
    void ctx.nextFrame().then(() => {
      if (!disposed) ctx.call('setFlowState', { color });
    });
  },
});
