// Run with node tests/hands.mjs. No real devices, video, model or network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const hand = readFileSync(new URL('../dist/wash-hand.js', import.meta.url), 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));
function fixture() {
  const requests = [], states = [], positions = [], frames = new Map(), timers = new Set();
  const button = {dataset: {}, querySelector: () => ({}), setAttribute() {}, blur() {}};
  const track = Object.assign(new EventTarget(), {stops: 0, stop() { this.stops++; }});
  const stream = {getTracks: () => [track], getVideoTracks: () => [track]};
  const video = {readyState: 2, async play() {}, pause() { this.paused = true; }};
  const document = Object.assign(new EventTarget(), {createElement(name) {
    assert.equal(name, 'video');
    return video;
  }});
  const model = {loads: 0, closes: 0, close() { this.closes++; },
    detectForVideo: () => ({landmarks: model.marks ? [model.marks] : []})};
  const window = Object.assign(new EventTarget(), {isSecureContext: true,
    async createWashHandModel() { model.loads++; return model; }});
  const mediaDevices = {getUserMedia(options) {
    return new Promise((resolve, reject) => requests.push({options, resolve, reject}));
  }};
  let id = 0;
  vm.runInNewContext(hand, {window, document, navigator: {mediaDevices}, AbortController,
    requestAnimationFrame(fn) { frames.set(++id, fn); return id; },
    cancelAnimationFrame: key => frames.delete(key),
    setTimeout(fn) { timers.add(fn); return fn; }, clearTimeout: fn => timers.delete(fn)
  });
  const device = window.WashHand.mount(button, (...s) => states.push(s), (...p) => positions.push(p));
  const click = () => button.onclick({detail: 1});
  function frame(ms, x, y) {
    assert.equal(frames.size, 1);
    const [key, draw] = frames.entries().next().value;
    frames.delete(key);
    video.currentTime = ms / 1000;
    model.marks = x == null ? null : Array.from({length: 21}, (_, i) =>
      [0, 5, 9, 13, 17].includes(i) ? {x, y} : {x: 1 - x, y: 1 - y});
    draw(ms);
  }
  function idle() {
    assert.equal(frames.size, 0);
    assert.equal(timers.size, 0);
    assert.equal(video.srcObject ?? null, null);
  }
  return {click, frame, idle, requests, states, positions, stream, track, device, model, video,
    window, document, button};
}

{
  const f = fixture();
  assert.equal(f.requests.length, 0);
  assert.equal(f.model.loads, 0);
  f.idle();
  f.window.isSecureContext = false;
  f.click();
  assert.equal(f.requests.length, 0);
  assert.deepEqual(f.states.at(-1), ['off', 'unavailable']);
  f.window.isSecureContext = true;
  f.click();
  assert.equal(f.requests[0].options.audio, false);
  assert.ok(f.requests[0].options.video);
  f.requests[0].reject({name: 'NotAllowedError'});
  await settle();
  assert.deepEqual(f.states.at(-1), ['off', 'denied']);
  assert.equal(f.model.loads, 0);
  f.click();
  f.click(); // Cancel before the browser returns a stream.
  f.requests[1].resolve(f.stream);
  await settle();
  assert.equal(f.track.stops, 1);
  assert.equal(f.model.loads, 0);
  assert.equal(f.button.dataset.state, 'off');
  f.idle();
  f.device.close();
}
for (const exit of ['hide', 'pagehide', 'stop', 'ended', 'close', 'toggle']) {
  const f = fixture();
  f.click();
  assert.equal(f.button.dataset.state, 'loading');
  f.requests[0].resolve(f.stream);
  await settle();
  assert.equal(f.button.dataset.state, 'live');
  assert.equal(f.video.muted, true);
  f.frame(100, .25, .7);
  f.frame(220, .75, .25);
  const [[x1, y1], [x2, y2]] = f.positions;
  assert.ok(x1 > 0 && x2 < 0 && y1 > 0 && y2 < 0, 'mirror the palm horizontally only');
  f.frame(280);
  assert.equal(f.positions.length, 2, 'brief occlusion should not drop the hand');
  f.frame(560);
  assert.deepEqual(f.positions.at(-1), [null, null]);
  if (exit === 'hide') {
    f.document.hidden = true;
    f.document.dispatchEvent(new Event('visibilitychange'));
  } else if (exit === 'pagehide') f.window.dispatchEvent(new Event('pagehide'));
  else if (exit === 'ended') f.track.dispatchEvent(new Event('ended'));
  else if (exit === 'toggle') f.click();
  else f.device[exit]();
  f.idle();
  f.device.close();
  assert.equal(f.button.onclick, null);
  assert.equal(f.video.paused, true);
  assert.equal(f.model.closes, 1);
  assert.equal(f.track.stops, 1);
}
console.log('PASS: opt-in, denial, late stream, mirrored palm, hand loss and six camera exit paths');
