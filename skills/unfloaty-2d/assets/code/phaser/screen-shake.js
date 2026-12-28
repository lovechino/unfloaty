// shake(this.cameras.main, 6, 150): up to 6 pixels sideways for 150 ms. Phaser puts the camera back by itself.
// A weaker shake never interrupts a stronger one. `strength` comes from the game's settings; 0 turns shaking off.
export function shake(camera, pixels, ms, strength = 1) {
  const intensity = (pixels * strength) / camera.width; // Phaser wants a fraction of the camera size, not pixels
  const now = camera.shakeEffect;
  if (intensity <= 0 || (now.isRunning && now.intensity.x >= intensity)) return;
  camera.shake(ms, intensity, true);
}
