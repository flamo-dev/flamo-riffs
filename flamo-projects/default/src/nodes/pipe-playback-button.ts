import { defineNodeScript } from '/vendor/flamo-runtime/index.js';

export default defineNodeScript({
  setup(_props, ctx) {
    const pipeId = '506:1';
    const labelId = '685471469:2';
    ctx.onActivate(undefined, () => {
      const pipe = ctx.scene.get(pipeId);
      if (!pipe) return;
      const before = pipe.call('getFlowState') as { running: boolean } | undefined;
      if (typeof before?.running !== 'boolean') return;
      pipe.call(before.running ? 'stopFlow' : 'startFlow');
      const after = pipe.call('getFlowState') as { running: boolean };
      ctx.scene.get(labelId)?.setText(after.running ? '暂停' : '开始');
      ctx.trace('pipe-playback', { pipeId, previous: before.running, running: after.running });
    });
  },
});
