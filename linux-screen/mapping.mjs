// SPDX-License-Identifier: MIT
// Texture UV v=0 is the TOP: glTF canvas textures have flipY=false.
export function fitRect(width, height, guestWidth, guestHeight) {
  const scale = Math.min(width / guestWidth, height / guestHeight);
  const w = guestWidth * scale, h = guestHeight * scale;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}
export function uvToGuest(u, v, rect, width, height) {
  if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
  const x = (u * width - rect.x) / rect.w;
  const y = (v * height - rect.y) / rect.h;
  return x < 0 || x > 1 || y < 0 || y > 1 ? null : { x, y };
}
