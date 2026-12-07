// Monsoon Cup — stamina: sprint drains, walking and idling recover.
// A tired player (red bar) runs at least 30% slower.

import { STAMINA } from './config.js';

export function drainStamina(player, dt, sprinting) {
  if (!sprinting) return;
  player.stamina = Math.max(0, player.stamina - STAMINA.sprintDrain * dt);
  player.sprinting = true;
}

export function recoverStamina(player, dt, moving) {
  // Called on a tick where the player is not sprinting: clear the flag first,
  // otherwise a chaser that stops would never recover.
  player.sprinting = false;
  const rate = moving ? STAMINA.recoverWalk : STAMINA.recoverIdle;
  player.stamina = Math.min(STAMINA.max, player.stamina + rate * dt);
}

export function tiredFactor(player) {
  return player.stamina < STAMINA.tiredBelow ? STAMINA.tiredFactor : 1;
}

export function staminaColor(player) {
  if (player.stamina < STAMINA.tiredBelow) return '#E23B3B';
  if (player.stamina < 50) return '#FFC21F';
  return '#37C871';
}

export function staminaBar(player) {
  // Bar drawn under the player: width in px, 0..26.
  return (26 * player.stamina) / STAMINA.max;
}
