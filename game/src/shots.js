// Turkey Run — screenshot scenes. One file, one job: given a scene name,
// play the real rules forward from a fresh world for a fixed number of
// steps, steered by the autopilot, so the frame is what a short game
// really looks like. The same seed always gives the same frame.
//
//   ?shot=start   the title screen over a farmyard already running
//   ?shot=play    mid-run, the turkey clearing a fence with the HUD up
//   ?shot=end     a run that ends caught, so the end screen shows
//   ?shot=escape  a run that reaches the forest gate (needs a long sim)

import { autopilot, createWorld, resetWorld, stepWorld } from './world.js';

const STEP = 1 / 60;
const START_SECONDS = 4;
const PLAY_SECONDS = 22;
const END_LIMIT_SECONDS = 600;
const ESCAPE_LIMIT_SECONDS = 900;

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best score to show. Any unknown name is the title scene.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'escape') {
    for (let i = 0; i < ESCAPE_LIMIT_SECONDS / STEP; i++) {
      stepWorld(world, STEP, autopilot(world, 'good'));
      if (world.screen === 'escaped') break;
    }
    return { screen: world.screen === 'escaped' ? 'escaped' : 'play', best: Math.floor(world.score) };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i++) {
      if (world.screen !== 'title') break;
      stepWorld(world, STEP, autopilot(world, 'good'));
    }
    if (world.screen !== 'title') return { screen: 'over', best: Math.floor(world.score) };
    // The attract run is on the title screen; switch it to play so the
    // HUD draws, keeping the world exactly where the sim left it.
    world.screen = 'play';
    return { screen: 'play', best: Math.floor(world.score) };
  }
  if (name === 'end') {
    // A hurried player: it reacts late and never ducks, so the hay and
    // the swinging knife catch it once the kitchen speeds up.
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i++) {
      if (world.screen !== 'title') break;
      stepWorld(world, STEP, autopilot(world, 'clumsy'));
    }
    return { screen: world.screen === 'over' ? 'over' : 'play', best: Math.floor(world.score) };
  }
  // start: a few seconds of attract mode, then the title screen.
  for (let i = 0; i < START_SECONDS / STEP; i++) {
    stepWorld(world, STEP, autopilot(world, 'good'));
  }
  return { screen: 'title', best: 0 };
}

export { createWorld };
