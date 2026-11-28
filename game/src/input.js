// Turkey Run — input. One file, one job: turn keyboard and pointer
// events into the small set of signals the world reads each step.
// The turkey auto-runs, so the player only ever jumps, ducks, sprints,
// starts, restarts and mutes. "Freeze" is simply holding nothing.

export const KEYS = {
  jump: ['Space', 'ArrowUp', 'KeyW'],
  duck: ['ArrowDown', 'KeyS'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  start: ['Enter'],
  restart: ['KeyR'],
  mute: ['KeyM'],
};

/**
 * A fresh input state. `held` is what is down right now; `pressed`
 * is what went down since the last step (edges, so a held jump does
 * not keep re-jumping). `consumed` lets the loop clear edges after
 * each fixed step.
 */
export function createInput() {
  return {
    held: { jump: false, duck: false, sprint: false },
    pressed: { jump: false, start: false, restart: false, mute: false },
    pointerDown: false,
    pointerPressed: false,
    // True when any movement key is held: the Gobble Freeze watches this.
    get anyMovement() {
      return this.held.jump || this.held.duck || this.held.sprint;
    },
  };
}

function keyGroup(code) {
  if (KEYS.jump.includes(code)) return 'jump';
  if (KEYS.duck.includes(code)) return 'duck';
  if (KEYS.sprint.includes(code)) return 'sprint';
  return null;
}

/** Attach listeners to a window and a canvas; returns a detach function. */
export function attachInput(input, target, canvas) {
  const onKeyDown = (event) => {
    // The page is a game: never let Space scroll it.
    if (event.code === 'Space') event.preventDefault();
    const group = keyGroup(event.code);
    if (group !== null) {
      if (!event.repeat && !input.held[group]) input.pressed.jump = input.pressed.jump || group === 'jump';
      input.held[group] = true;
      return;
    }
    if (KEYS.start.includes(event.code) && !event.repeat) input.pressed.start = true;
    if (KEYS.restart.includes(event.code) && !event.repeat) input.pressed.restart = true;
    if (KEYS.mute.includes(event.code) && !event.repeat) input.pressed.mute = true;
  };
  const onKeyUp = (event) => {
    const group = keyGroup(event.code);
    if (group !== null) input.held[group] = false;
  };
  const onPointerDown = (event) => {
    event.preventDefault();
    input.pointerDown = true;
    input.pointerPressed = true;
  };
  const onPointerUp = () => {
    input.pointerDown = false;
  };
  const onBlur = () => {
    input.held.jump = false;
    input.held.duck = false;
    input.held.sprint = false;
    input.pointerDown = false;
  };
  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  target.addEventListener('pointerup', onPointerUp);
  return () => {
    target.removeEventListener('keydown', onKeyDown);
    target.removeEventListener('keyup', onKeyUp);
    target.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointerdown', onPointerDown);
    target.removeEventListener('pointerup', onPointerUp);
  };
}

/** Clear the edge flags after a fixed step has read them. */
export function clearPressed(input) {
  input.pressed.jump = false;
  input.pressed.start = false;
  input.pressed.restart = false;
  input.pressed.mute = false;
  input.pointerPressed = false;
}

/**
 * The control signal the world reads each step. A pointer press is a
 * jump while playing (tap to hop) and a start/restart on the menus.
 */
export function readControls(input) {
  return {
    jump: input.pressed.jump || input.pointerPressed,
    duck: input.held.duck,
    sprint: input.held.sprint,
    anyMovement: input.anyMovement || input.pointerDown,
  };
}
