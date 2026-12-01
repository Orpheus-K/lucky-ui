const host = typeof globalThis === 'undefined' ? undefined : globalThis;
const frames =
  typeof host?.requestAnimationFrame === 'function' && typeof host.cancelAnimationFrame === 'function'
    ? host
    : undefined;

export function requestFrame(callback: () => void): number {
  return frames
    ? frames.requestAnimationFrame(callback)
    : (setTimeout(callback, 16) as unknown as number);
}

export function cancelFrame(id: number) {
  if (frames) frames.cancelAnimationFrame(id);
  else clearTimeout(id);
}
