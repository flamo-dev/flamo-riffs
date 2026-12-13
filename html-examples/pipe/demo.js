import { language, text } from '../common/riffs-language.js';
import { attachPipePreview } from './preview-viewport.js?v=c1099bbb';

// Exact behavior roots from the installed exports. These packages have no
// element-level surface methods; the managed pipe scripts expose RuntimeNode
// methods. Resolve within each element's own instance, never by global name.
const components = {
  '1': { nodes: ['121:1'], contract: 'sha256:c8768f00327bcfa5c36d9c4d2e1c8395f4c0c85abbc24387218134310663007a' },
  '2': { nodes: ['119:3'], contract: 'sha256:32c2dec15dc0dcbe7ec4a3a3c9569bac21cf0c8d3f179fcbaf868bfde85b5f4a' },
  '3': { nodes: ['119:36'], contract: 'sha256:979976a70684a969ce5be7861232bda4b9e30ac2bd7d102560a32a427e85982d' },
  '4': { nodes: ['148:1'], contract: 'sha256:87b93fdbc5d584144ffd5deb83a147d5f07c47668f8836728d59d66709f34eb3' },
  group: { nodes: ['134:1', '135:469', '135:477', '135:485'], contract: 'sha256:16beee8b86221de0ab4f18c9e0f0fce8499b248b8e71da7d88154177b3ae8874' },
};

const cards = [...document.querySelectorAll('[data-pipe]')];
function updateOverview() {
  const running = cards.filter(card => card.dataset.running === 'true').length;
  const ready = cards.filter(card => card.dataset.ready === 'true').length;
  const failed = cards.filter(card => card.dataset.failed === 'true').length;
  document.querySelector('#running-count').textContent = String(running).padStart(2, '0');
  document.querySelector('#workspace-status').textContent = failed
    ? text(`${ready} / 5 ready · ${failed} to retry`, `${ready} / 5 已就绪 · ${failed} 个组件待重试`)
    : ready === cards.length ? text('All ready · Independent controls', '全部就绪 · 独立控制')
      : text(`${ready} / 5 ready`, `${ready} / 5 组件已就绪`);
}

language.addEventListener('change', updateOverview);

for (const card of cards) {
  const key = card.dataset.pipe;
  const tag = `flamo-pipe-${key}`;
  const config = components[key];
  const element = card.querySelector(tag);
  const play = card.querySelector('[data-action="play"]');
  const direction = card.querySelector('[data-action="direction"]');
  const buttons = [play, direction];
  const overlay = card.querySelector('.loading-overlay');
  const errorMessage = card.querySelector('.card-error');
  let handles = [];
  let busy = false;
  let generation = 0;
  let timer;
  let disposePreview = () => {};

  function fail(error) {
    clearTimeout(timer);
    disposePreview();
    card.dataset.failed = 'true';
    card.dataset.ready = 'false';
    delete card.dataset.running;
    buttons.forEach(button => { button.disabled = true; });
    overlay.hidden = false;
    card.querySelector('.loading-indicator').hidden = true;
    card.querySelector('.retry').hidden = false;
    renderLabels();
    errorMessage.hidden = false;
    console.error(`[Pipe demo] ${tag}`, error);
    updateOverview();
  }

  function readStates() {
    if (!handles.length) throw new Error('Pipe behavior is not ready');
    return handles.map(handle => {
      const state = handle.call('getFlowState');
      if (state?.ready === false || state?.error) throw new Error(state.error || 'Pipe motion is still initializing');
      if (!state || typeof state.running !== 'boolean' || !['forward', 'reverse'].includes(state.direction)) {
        throw new Error('Unexpected pipe state');
      }
      return state;
    });
  }

  function reverseFlow() {
    const before = readStates();
    const next = before.every(state => state.direction === 'forward') ? 'reverse' : 'forward';
    handles.forEach((handle, index) => {
      handle.call('setFlowState', { direction: next });
      if (!before[index].running) handle.call('stopFlow');
    });
    const after = readStates();
    if (after.some((state, index) => state.direction !== next || state.running !== before[index].running)) {
      throw new Error('Pipe did not acknowledge direction change');
    }
    return after;
  }

  function render(states = readStates()) {
    const running = states.every(state => state.running);
    const uniformDirection = states.every(state => state.direction === states[0].direction);
    card.dataset.running = String(running);
    card.dataset.direction = uniformDirection ? states[0].direction : 'mixed';
    renderLabels();
    updateOverview();
  }

  function renderLabels() {
    const pill = card.querySelector('[data-state-label]');
    if (card.dataset.ready !== 'true') {
      const failed = card.dataset.failed === 'true';
      pill.textContent = failed ? text('Unavailable', '暂不可用') : text('Loading', '加载中');
      card.querySelector('[data-loading-message]').textContent = failed
        ? text('Component unavailable. Reload to try again.', '组件暂不可用，请刷新重试')
        : key === 'group' ? text('Loading pipe network…', '正在加载管网…') : text('Loading pipe…', '正在加载管道…');
      if (failed) errorMessage.textContent = location.protocol === 'file:'
        ? text('Open this page through a local HTTP server.', '请通过本地 HTTP 服务打开此页面。')
        : text('Could not load or control this component. Check the resource server and reload.', '加载或控制失败，请检查本地资源服务后刷新重试。');
      return;
    }
    const running = card.dataset.running === 'true';
    const forward = card.dataset.direction === 'forward';
    const flow = card.dataset.direction === 'mixed' ? text('Mixed', '混合') : forward ? text('Forward', '正向') : text('Reverse', '反向');
    const next = forward ? text('Reverse', '反向') : text('Forward', '正向');
    const action = running ? text('Pause', '暂停') : text('Start', '开始');
    const name = card.querySelector('h3').textContent;
    pill.textContent = running ? text('Running', '运行中') : text('Paused', '已暂停');
    play.querySelector('span').textContent = action;
    play.querySelector('use').setAttribute('href', running ? '#icon-pause' : '#icon-play');
    play.setAttribute('aria-label', text(action + ' ' + name, action + name));
    direction.querySelector('span').textContent = flow;
    direction.querySelector('use').setAttribute('href', forward ? '#icon-forward' : '#icon-reverse');
    direction.title = text(flow + ' flow. Switch to ' + next + '.', '当前' + flow + '，点击切换为' + next);
    direction.setAttribute('aria-label', name + ' · ' + direction.title);
  }

  language.addEventListener('change', renderLabels);
  async function bind() {
    const current = ++generation;
    try {
      await element.ready;
      if (current !== generation || !element.isConnected) return;
      const actual = config.nodes.map(id => element.instance.scene.get(id));
      if (actual.some(handle => !handle)) throw new Error('Exported pipe node is missing');
      handles = actual;
      // Some managed motion scripts finish mounting their particle pool after
      // the custom element's ready event. Do not enable controls prematurely.
      const deadline = performance.now() + 10000;
      while (true) {
        if (current !== generation || !element.isConnected) return;
        try { readStates(); break; }
        catch (error) {
          if (performance.now() >= deadline) throw error;
          await new Promise(resolve => setTimeout(resolve, 80));
        }
      }
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        handles.forEach(handle => handle.call('stopFlow'));
      }
      disposePreview();
      disposePreview = attachPipePreview(element, config.nodes);
      clearTimeout(timer);
      card.dataset.ready = 'true';
      card.dataset.failed = 'false';
      overlay.hidden = true;
      errorMessage.hidden = true;
      element.inert = false;
      element.setAttribute('aria-busy', 'false');
      render();
      buttons.forEach(button => { button.disabled = false; });
    } catch (error) {
      if (current === generation) fail(error);
    }
  }

  function reset() {
    generation++;
    disposePreview();
    disposePreview = () => {};
    handles = [];
    card.dataset.ready = 'false';
    card.dataset.failed = 'false';
    delete card.dataset.running;
    buttons.forEach(button => { button.disabled = true; });
    renderLabels();
    overlay.hidden = false;
    errorMessage.hidden = true;
    card.querySelector('.loading-indicator').hidden = false;
    card.querySelector('.retry').hidden = true;
    clearTimeout(timer);
    timer = setTimeout(() => fail(new Error('Component load timed out')), 45000);
    updateOverview();
  }

  async function control(action) {
    if (busy || card.dataset.ready !== 'true') return;
    busy = true;
    buttons.forEach(button => { button.disabled = true; });
    try {
      if (action === 'play') {
        const method = readStates().every(state => state.running) ? 'stopFlow' : 'startFlow';
        handles.forEach(handle => handle.call(method));
        const after = readStates();
        if (after.some(state => state.running !== (method === 'startFlow'))) {
          throw new Error('Pipe did not acknowledge playback change');
        }
        render(after);
      } else {
        render(reverseFlow());
      }
    } catch (error) { fail(error); }
    finally {
      busy = false;
      if (card.dataset.ready === 'true') buttons.forEach(button => { button.disabled = false; });
    }
  }

  play.addEventListener('click', () => control('play'));
  direction.addEventListener('click', () => control('direction'));
  card.querySelector('.retry').addEventListener('click', () => location.reload());
  element.addEventListener('flamo-loading', reset);
  element.addEventListener('flamo-ready', bind);
  element.addEventListener('flamo-error', event => fail(event.detail));
  for (const event of ['flamo-disconnected', 'flamo-destroyed']) {
    element.addEventListener(event, () => { reset(); clearTimeout(timer); });
  }
  reset();
  if (location.protocol === 'file:') {
    fail(new Error('HTTP server required'));
    continue;
  }
  // Import each package independently so one missing component cannot prevent
  // the remaining cards from loading. Keep generated exports byte-for-byte.
  (async () => {
    const base = `./${tag}-web-component/`;
    const response = await fetch(`${base}manifest.json`);
    if (!response.ok) throw new Error(`Manifest HTTP ${response.status}`);
    const manifest = await response.json();
    if (manifest.integration?.contractId !== config.contract) throw new Error('Component contract changed; review node bindings before upgrading');
    await import(`${base}dist/${tag}.js`);
    await customElements.whenDefined(tag);
    if (element.getAttribute('data-flamo-state') === 'ready') await bind();
  })().catch(fail);
}
