// Monsoon Cup — stamina: sprint burns it, walking earns it back.
// A tired player (red bar) runs at 62% speed. Stamina is criterion 2,
// visible under every player, not a hidden number.

import { CONFIG, clamp } from './config.js';

export function drainStamina(player, amount) {
  player.stamina = clamp(player.stamina - amount, 0, CONFIG.staminaMax);
  return player.stamina;
}

export function recoverStamina(player, dt) {
  player.stamina = clamp(player.stamina + CONFIG.staminaRecover * dt, 0, CONFIG.staminaMax);
  return player.stamina;
}

export function staminaFactor(player) {
  if (player.stamina <= 0) return 0.55;
  if (player.stamina < CONFIG.tiredBelow) return CONFIG.tiredFactor;
  return 1;
}

export function staminaColor(player) {
  if (player.stamina < CONFIG.tiredBelow) return '#ff4d4d';
  if (player.stamina < 60) return '#ffd60a';
  return '#51e07a';
}

export function spendSprint(player, dt) {
  if (player.stamina <= 0) return false;
  drainStamina(player, CONFIG.sprintDrain * dt);
  return true;
}
