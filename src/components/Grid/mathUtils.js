export function now() {
    return typeof performance !== "undefined" ? performance.now() : Date.now();
}

export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

export function clamp01(value) {
    return clamp(value, 0, 1);
}

export function lerp(a, b, t) {
    return a + (b - a) * t;
}

export function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

export function getProximity(pointer, cell, radius) {
    const dx = pointer.x - cell.cx;
    const dy = pointer.y - cell.cy;
    const distance = Math.hypot(dx, dy);
    return clamp01(1 - distance / radius);
}

export function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
}

function hash3(x, y, z) {
    let h =
        Math.imul(x, 0x27d4eb2d) ^
        Math.imul(y, 0x165667b1) ^
        Math.imul(z, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}

function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
}

export function valueNoise3(x, y, z) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    const u = fade(x - xi);
    const v = fade(y - yi);
    const w = fade(z - zi);

    const x00 = lerp(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u);
    const x10 = lerp(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u);
    const x01 = lerp(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u);
    const x11 = lerp(
        hash3(xi, yi + 1, zi + 1),
        hash3(xi + 1, yi + 1, zi + 1),
        u,
    );

    return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
}
