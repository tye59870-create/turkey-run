// Turkey Run — the loop. One file, one job: wire the canvas, the input,
// the sound and the world together, run the fixed-step loop, and handle
// the ?shot= scenes (one staged frame, no loop) for screenshots.

import { VIEW, GROUND_Y } from './config.js';
import { createWorld, resetWorld, stepWorld, autopilot } from './world.js';
import { render } from './render.js';
import { createInput, attachInput, clearPressed, readControls } from './input.js';
import { createAudio, play, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

function loadBest() {
  try {
    const raw = window.localStorage.getItem('turkeyRunBest');
    const n = raw === null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem('turkeyRunBest', String(best));
  } catch {
    // Storage can be off (private mode, file://): the game plays on.
  }
}

function setupCanvas() {
  const canvas = document.getElementById('game');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  // Fit the page while keeping the 16:9 frame.
  const fit = () => {
    const w = Math.min(window.innerWidth - 16, (window.innerHeight - 90) * (VIEW.width / VIEW.height));
    canvas.style.width = `${Math.max(320, Math.floor(w))}px`;
    canvas.style.height = `${Math.max(180, Math.floor(w * (VIEW.height / VIEW.width)))}px`;
  };
  window.addEventListener('resize', fit);
  fit();
  return { canvas, ctx };
}

function main() {
  const { canvas, ctx } = setupCanvas();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = parseInt(params.get('seed') ?? '1', 10) || 1;
  const world = createWorld(seed);
  world.best = loadBest();

  // --- Screenshot mode: stage one scene, draw one frame, stop.
  if (shot !== null) {
    const staged = stageShot(shot, world);
    world.screen = staged.screen;
    if (staged.best > world.best) world.best = staged.best;
    render(ctx, world);
    document.title = `Turkey Run — ${shot}`;
    window.__shotReady = true;
    return;
  }

  // --- Interactive mode.
  const input = createInput();
  attachInput(input, window, canvas);
  const audio = createAudio();
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      acc -= STEP;
      steps += 1;
      tick();
    }
    render(ctx, world);
  }

  function tick() {
    if (input.pressed.mute) {
      toggleMute(audio);
      play(audio, 'click');
    }

    if (world.screen === 'title') {
      if (input.pressed.start || input.pointerPressed) {
        resetWorld(world);
        world.best = loadBest();
        world.screen = 'play';
        play(audio, 'click');
        clearPressed(input);
        return;
      }
      stepWorld(world, STEP, autopilot(world, 'good'));
    } else if (world.screen === 'play') {
      stepWorld(world, STEP, readControls(input));
      for (const event of world.events) play(audio, event);
      if (world.screen === 'over' || world.screen === 'escaped') saveBest(world.best);
    } else {
      // Over or escaped: wait for a restart.
      stepWorld(world, STEP, readControls(input));
      if (input.pressed.restart || input.pressed.start || input.pointerPressed) {
        resetWorld(world);
        world.best = loadBest();
        world.screen = 'play';
        play(audio, 'click');
        clearPressed(input);
        return;
      }
    }
    clearPressed(input);
  }

  requestAnimationFrame(frame);
}

main();
