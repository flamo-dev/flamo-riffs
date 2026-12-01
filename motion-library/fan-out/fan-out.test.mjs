import test from 'node:test';
import assert from 'node:assert/strict';
import { playFanOut } from './1.0.0/fan-out.js';

test('starts from each current pose, fades out, and restores on interruption, completion and replay', t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const listeners = new Set();
  const transform = {m00:0,m01:-1,m02:50,m10:1,m11:0,m12:60};
  const poses = new Map([
    ['left',{transform:{...transform},opacity:0.8,visible:true}],
    ['right',{transform:{...transform,m02:24},opacity:0.6,visible:true}],
  ]);
  const original = structuredClone(poses);
  const ctx = {
    probe: id => poses.get(id),
    onUpdate: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    node: id => {
      const pose = poses.get(id);
      return pose && {
        set: (field,value) => { assert.equal(field,'TransformCpt.transform'); pose.transform = value; },
        setOpacity: value => { pose.opacity = value; }, setVisible: value => { pose.visible = value; },
      };
    },
  };
  const items = [{id:'left',dx:-80,dy:-40},{id:'right',dx:100,dy:30}];
  const advance = ms => { now += ms; for (const fn of listeners) fn(); };
  let reset = playFanOut(ctx,items,100);
  advance(0); assert.deepEqual(poses,original);
  advance(50); assert.equal(poses.get('left').transform.m02,-20); assert.equal(poses.get('left').opacity,0.1);
  reset(); assert.equal(listeners.size,0); assert.deepEqual(poses,original);
  reset = playFanOut(ctx,items,100);
  advance(100); assert.equal(listeners.size,0); assert.equal(poses.get('right').transform.m02,124);
  assert.equal(poses.get('right').visible,false); assert.equal(poses.get('right').opacity,0);
  reset(); reset(); assert.deepEqual(poses,original);
  assert.throws(() => playFanOut(ctx,[items[0],items[0]],100), /distinct/); assert.equal(listeners.size,0);
});
