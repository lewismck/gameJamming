import { PALETTE } from '../palette.js';
import { getSprite, drawSprite } from '../spriteCache.js';
import { createRng } from '../rng.js';

// Helper: wrap value in [0, max)
function wrap(val, max) {
    const m = Math.max(1, max);
    return ((val % m) + m) % m;
}

// ---------------------------------------------------------------------------
// Sector 0: NEON NEBULA
// Baked nebula cloud tile + 3-layer twinkling parallax stars + shaded planets
// ---------------------------------------------------------------------------
export function createNeonNebulaTheme(seed = 101) {
    let rng = createRng(seed);
    let stars = [];
    let planets = [];
    let scrollY = 0;
    let tick = 0;

    function initEntities() {
        rng = createRng(seed);
        stars = [];
        const colors = [PALETTE.starWhite, PALETTE.electricCyan, PALETTE.hotPink, PALETTE.laserYellow];
        for (let i = 0; i < 70; i++) {
            const layer = (i % 3) + 1; // 1 (slow/far), 2 (mid), 3 (fast/near)
            stars.push({
                u: rng.next(),
                v: rng.next(),
                size: layer === 3 ? 2.5 : (layer === 2 ? 1.8 : 1.2),
                speed: layer * 0.35,
                color: rng.pick(colors),
                phase: rng.range(0, Math.PI * 2),
                cross: layer === 3 && rng.chance(0.4),
            });
        }

        const planetPalettes = [
            { body: '#9D4DFF', band: '#FF2E97', rim: '#22F0FF', ring: '#FFE45E' },
            { body: '#FF2E97', band: '#1A0B3D', rim: '#FFE45E', ring: '#22F0FF' },
            { body: '#1E3A8A', band: '#22F0FF', rim: '#7CFF4F', ring: '#FF2E97' },
        ];
        planets = [];
        for (let i = 0; i < 2; i++) {
            const pal = planetPalettes[i % planetPalettes.length];
            planets.push({
                u: 0.22 + i * 0.54 + rng.range(-0.08, 0.08),
                yOffset: i * 380 + rng.range(40, 140),
                radius: rng.range(26, 42),
                speed: 0.25 + i * 0.12,
                pal,
                hasRing: i === 0 || rng.chance(0.5),
                tilt: rng.range(-0.35, 0.35),
                key: `nebula-planet-${seed}-${i}`,
            });
        }
    }

    initEntities();

    function getNebulaTile(w, h) {
        const tileW = Math.max(256, Math.min(512, Math.round(w)));
        const tileH = Math.max(256, Math.min(512, Math.round(h)));
        return getSprite(`nebula-tile-${seed}-${tileW}x${tileH}`, tileW, tileH, (g) => {
            g.fillStyle = PALETTE.bgDeep;
            g.fillRect(0, 0, tileW, tileH);

            const tileRng = createRng(seed + 77);
            const blobs = [
                { color: 'rgba(157, 77, 255, 0.16)', count: 6 },
                { color: 'rgba(255, 46, 151, 0.13)', count: 5 },
                { color: 'rgba(34, 240, 255, 0.08)', count: 4 },
            ];
            blobs.forEach(({ color, count }) => {
                for (let i = 0; i < count; i++) {
                    const cx = tileRng.range(0, tileW);
                    const cy = tileRng.range(0, tileH);
                    const r = tileRng.range(tileW * 0.2, tileW * 0.48);
                    // Draw wrapped copies so vertical seam is smooth
                    for (const dy of [-tileH, 0, tileH]) {
                        const grad = g.createRadialGradient(cx, cy + dy, 0, cx, cy + dy, r);
                        grad.addColorStop(0, color);
                        grad.addColorStop(1, 'rgba(11, 6, 32, 0)');
                        g.fillStyle = grad;
                        g.beginPath();
                        g.arc(cx, cy + dy, r, 0, Math.PI * 2);
                        g.fill();
                    }
                }
            });
        });
    }

    function getPlanetSprite(p) {
        const pad = p.hasRing ? Math.ceil(p.radius * 2.2) : Math.ceil(p.radius * 1.25);
        const size = pad * 2;
        return getSprite(p.key, size, size, (g) => {
            const cx = pad;
            const cy = pad;
            const r = p.radius;

            // Back half of ring
            if (p.hasRing) {
                g.save();
                g.translate(cx, cy);
                g.rotate(p.tilt);
                g.strokeStyle = PALETTE.outline;
                g.lineWidth = 7;
                g.beginPath();
                g.ellipse(0, 0, r * 1.85, r * 0.5, 0, Math.PI, Math.PI * 2);
                g.stroke();
                g.strokeStyle = p.pal.ring;
                g.lineWidth = 3.5;
                g.beginPath();
                g.ellipse(0, 0, r * 1.85, r * 0.5, 0, Math.PI, Math.PI * 2);
                g.stroke();
                g.restore();
            }

            // Planet body with dark outline
            g.fillStyle = PALETTE.outline;
            g.beginPath();
            g.arc(cx, cy, r + 2, 0, Math.PI * 2);
            g.fill();

            g.fillStyle = p.pal.body;
            g.beginPath();
            g.arc(cx, cy, r, 0, Math.PI * 2);
            g.fill();

            // Atmospheric bands (clipped by drawing chord strips inside circle)
            g.save();
            g.beginPath();
            g.arc(cx, cy, r - 1, 0, Math.PI * 2);
            g.clip();

            g.fillStyle = p.pal.band;
            g.globalAlpha = 0.45;
            g.fillRect(cx - r, cy - r * 0.45, r * 2, r * 0.22);
            g.fillRect(cx - r, cy + r * 0.1, r * 2, r * 0.28);

            // Terminator crescent shadow on bottom-right
            g.globalAlpha = 0.5;
            g.fillStyle = PALETTE.bgDeep;
            g.beginPath();
            g.arc(cx + r * 0.35, cy + r * 0.25, r * 1.05, 0, Math.PI * 2);
            g.fill();
            g.restore();

            // Neon rim highlight on top-left
            g.strokeStyle = p.pal.rim;
            g.lineWidth = 2;
            g.beginPath();
            g.arc(cx, cy, r - 1, Math.PI * 0.85, Math.PI * 1.65);
            g.stroke();

            // Front half of ring
            if (p.hasRing) {
                g.save();
                g.translate(cx, cy);
                g.rotate(p.tilt);
                g.strokeStyle = PALETTE.outline;
                g.lineWidth = 7;
                g.beginPath();
                g.ellipse(0, 0, r * 1.85, r * 0.5, 0, 0, Math.PI);
                g.stroke();
                g.strokeStyle = p.pal.ring;
                g.lineWidth = 3.5;
                g.beginPath();
                g.ellipse(0, 0, r * 1.85, r * 0.5, 0, 0, Math.PI);
                g.stroke();
                g.restore();
            }
        });
    }

    return {
        name: 'NEON NEBULA',
        stars,
        planets,
        update(dt = 1) {
            tick += dt;
            scrollY += 0.35 * dt;
        },
        draw(ctx, w, h) {
            const tile = getNebulaTile(w, h);
            const offset = wrap(scrollY, h);
            ctx.drawImage(tile.canvas, 0, offset - h, w, h);
            ctx.drawImage(tile.canvas, 0, offset, w, h);

            // Twinkling parallax stars (stepped 6fps arcade blink)
            const stepTick = Math.floor(tick / 10);
            for (let i = 0; i < stars.length; i++) {
                const s = stars[i];
                const sx = s.u * w;
                const sy = wrap(s.v * h + tick * s.speed, h);
                const blink = ((stepTick + i) % 5 === 0) ? 0.35 : 0.9;
                ctx.save();
                ctx.globalAlpha = blink;
                ctx.fillStyle = s.color;
                ctx.fillRect(sx - s.size / 2, sy - s.size / 2, s.size, s.size);
                if (s.cross) {
                    ctx.fillRect(sx - s.size * 1.4, sy - 0.5, s.size * 2.8, 1);
                    ctx.fillRect(sx - 0.5, sy - s.size * 1.4, 1, s.size * 2.8);
                }
                ctx.restore();
            }

            // Shaded retro planets
            const cycleH = h + 260;
            for (let i = 0; i < planets.length; i++) {
                const p = planets[i];
                const px = p.u * w;
                const py = wrap(p.yOffset + tick * p.speed, cycleH) - 130;
                const sprite = getPlanetSprite(p);
                ctx.save();
                ctx.globalAlpha = 0.78;
                drawSprite(ctx, sprite, px, py);
                ctx.restore();
            }
        },
        resize() {},
    };
}

// ---------------------------------------------------------------------------
// Sector 1: SYNTH GRID
// Outrun horizon: striped sunset sun, mountain silhouettes, scrolling grid
// ---------------------------------------------------------------------------
export function createSynthGridTheme(seed = 202) {
    const rng = createRng(seed);
    let tick = 0;
    const stars = Array.from({ length: 36 }, () => ({
        u: rng.next(),
        v: rng.range(0.02, 0.52),
        size: rng.chance(0.3) ? 2 : 1.5,
        color: rng.pick([PALETTE.starWhite, PALETTE.electricCyan, PALETTE.hotPink]),
    }));

    // Deterministic jagged mountain ridge points
    const ridge1 = Array.from({ length: 13 }, (_, i) => ({
        u: i / 12,
        h: i === 0 || i === 12 ? 0.05 : rng.range(0.05, 0.16),
    }));
    const ridge2 = Array.from({ length: 17 }, (_, i) => ({
        u: i / 16,
        h: i === 0 || i === 16 ? 0.03 : rng.range(0.02, 0.09),
    }));

    function getSunSprite(radius) {
        const r = Math.max(36, Math.round(radius));
        const size = r * 2 + 8;
        return getSprite(`synth-sun-${r}`, size, size, (g) => {
            const cx = size / 2;
            const cy = size / 2;
            const grad = g.createLinearGradient(0, cy - r, 0, cy + r);
            grad.addColorStop(0, PALETTE.laserYellow);
            grad.addColorStop(0.55, PALETTE.sunsetOrange);
            grad.addColorStop(1, PALETTE.hotPink);

            g.fillStyle = grad;
            g.beginPath();
            g.arc(cx, cy, r, 0, Math.PI * 2);
            g.fill();

            // Cut horizontal scanline gaps in bottom half
            g.globalCompositeOperation = 'destination-out';
            g.fillStyle = '#000';
            for (let i = 0; i < 6; i++) {
                const sliceY = cy + r * 0.05 + i * (r * 0.16);
                const sliceH = 2 + i * 1.4;
                g.fillRect(cx - r - 2, sliceY, r * 2 + 4, sliceH);
            }
            g.globalCompositeOperation = 'source-over';
        });
    }

    return {
        name: 'SYNTH GRID',
        stars,
        update(dt = 1) {
            tick += dt;
        },
        draw(ctx, w, h) {
            const horizonY = Math.round(h * 0.58);

            // Sky gradient
            const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
            skyGrad.addColorStop(0, PALETTE.bgDeep);
            skyGrad.addColorStop(0.7, PALETTE.bgMid);
            skyGrad.addColorStop(1, '#3B0A45');
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, w, horizonY);

            // Ground base
            ctx.fillStyle = '#0E0522';
            ctx.fillRect(0, horizonY, w, h - horizonY);

            // Upper sky stars
            const blinkStep = Math.floor(tick / 12);
            stars.forEach((s, idx) => {
                ctx.fillStyle = s.color;
                ctx.globalAlpha = (blinkStep + idx) % 6 === 0 ? 0.35 : 0.85;
                ctx.fillRect(s.u * w, s.v * h, s.size, s.size);
            });
            ctx.globalAlpha = 1;

            // Striped Synthwave Sun
            const sunRadius = Math.min(w, h) * 0.18;
            const sunSprite = getSunSprite(sunRadius);
            drawSprite(ctx, sunSprite, w * 0.5, horizonY - sunRadius * 0.35);

            // Far mountain silhouette
            ctx.fillStyle = '#14082E';
            ctx.strokeStyle = PALETTE.ultraviolet;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, horizonY);
            ridge1.forEach(pt => ctx.lineTo(pt.u * w, horizonY - pt.h * h));
            ctx.lineTo(w, horizonY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Near mountain silhouette
            ctx.fillStyle = PALETTE.bgDeep;
            ctx.strokeStyle = PALETTE.hotPink;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, horizonY);
            ridge2.forEach(pt => ctx.lineTo(pt.u * w, horizonY - pt.h * h));
            ctx.lineTo(w, horizonY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Perspective grid in bottom section (low alpha so bullets stay readable)
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, horizonY, w, h - horizonY);
            ctx.clip();

            ctx.strokeStyle = 'rgba(255, 46, 151, 0.28)';
            ctx.lineWidth = 1;
            const vanishX = w * 0.5;
            const numRays = 12;
            for (let i = -numRays; i <= numRays; i++) {
                ctx.beginPath();
                ctx.moveTo(vanishX + i * (w * 0.03), horizonY);
                ctx.lineTo(vanishX + i * (w * 0.22), h);
                ctx.stroke();
            }

            // Scrolling horizontal perspective bars
            const gridPhase = (tick * 0.015) % 1;
            const numBars = 9;
            ctx.strokeStyle = 'rgba(34, 240, 255, 0.26)';
            for (let i = 0; i < numBars; i++) {
                const t = (i + gridPhase) / numBars;
                const y = horizonY + Math.pow(t, 2.1) * (h - horizonY);
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }

            // Neon horizon divider line
            ctx.strokeStyle = PALETTE.electricCyan;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, horizonY);
            ctx.lineTo(w, horizonY);
            ctx.stroke();
            ctx.restore();
        },
        resize() {},
    };
}

// ---------------------------------------------------------------------------
// Sector 2: ASTEROID ALLEY
// Parallax lumpy rocks with craters + neon rims, and dust streaks
// ---------------------------------------------------------------------------
export function createAsteroidAlleyTheme(seed = 303) {
    const rng = createRng(seed);
    let tick = 0;

    const dust = Array.from({ length: 45 }, () => ({
        u: rng.next(),
        v: rng.next(),
        len: rng.range(6, 18),
        speed: rng.range(0.6, 1.8),
        color: rng.pick(['rgba(255, 247, 255, 0.25)', 'rgba(34, 240, 255, 0.22)', 'rgba(157, 77, 255, 0.25)']),
    }));

    const rocks = Array.from({ length: 14 }, (_, idx) => {
        const layer = (idx % 3) + 1;
        const radius = layer === 3 ? rng.range(24, 34) : (layer === 2 ? rng.range(16, 24) : rng.range(10, 15));
        const rimColors = [PALETTE.electricCyan, PALETTE.hotPink, PALETTE.ultraviolet, PALETTE.laserYellow];
        const vertices = [];
        const vCount = 9;
        for (let v = 0; v < vCount; v++) {
            const ang = (v / vCount) * Math.PI * 2;
            const r = radius * rng.range(0.74, 1.08);
            vertices.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
        }
        return {
            key: `asteroid-${seed}-${idx}`,
            u: rng.next(),
            v: rng.next(),
            radius,
            vertices,
            craters: [
                { x: rng.range(-radius * 0.28, radius * 0.25), y: rng.range(-radius * 0.25, radius * 0.25), r: radius * 0.22 },
                { x: rng.range(-radius * 0.3, radius * 0.3), y: rng.range(-radius * 0.3, radius * 0.3), r: radius * 0.13 },
            ],
            speedY: layer * 0.32,
            rotSpeed: rng.range(-0.008, 0.008),
            rot0: rng.range(0, Math.PI * 2),
            rim: rng.pick(rimColors),
            layer,
        };
    });

    function getRockSprite(rock) {
        const size = Math.ceil(rock.radius * 2.6);
        return getSprite(rock.key, size, size, (g) => {
            const cx = size / 2;
            const cy = size / 2;
            g.save();
            g.translate(cx, cy);

            g.beginPath();
            rock.vertices.forEach((pt, i) => {
                if (i === 0) g.moveTo(pt.x, pt.y);
                else g.lineTo(pt.x, pt.y);
            });
            g.closePath();

            g.fillStyle = '#1F1638';
            g.fill();
            g.lineWidth = 3;
            g.strokeStyle = PALETTE.outline;
            g.stroke();

            // Craters
            g.fillStyle = '#120B24';
            g.strokeStyle = 'rgba(157, 77, 255, 0.35)';
            g.lineWidth = 1;
            rock.craters.forEach(c => {
                g.beginPath();
                g.arc(c.x, c.y, c.r, 0, Math.PI * 2);
                g.fill();
                g.stroke();
            });

            // Neon rim highlight on top edge
            g.strokeStyle = rock.rim;
            g.lineWidth = 1.5;
            g.beginPath();
            for (let i = 0; i < 4; i++) {
                const pt = rock.vertices[i];
                if (i === 0) g.moveTo(pt.x, pt.y);
                else g.lineTo(pt.x, pt.y);
            }
            g.stroke();
            g.restore();
        });
    }

    return {
        name: 'ASTEROID ALLEY',
        rocks,
        update(dt = 1) {
            tick += dt;
        },
        draw(ctx, w, h) {
            ctx.fillStyle = PALETTE.bgDeep;
            ctx.fillRect(0, 0, w, h);

            // Dust streaks
            for (let i = 0; i < dust.length; i++) {
                const d = dust[i];
                const x = d.u * w;
                const y = wrap(d.v * h + tick * d.speed, h);
                ctx.strokeStyle = d.color;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x, y + d.len);
                ctx.stroke();
            }

            // Parallax asteroids
            const padH = h + 80;
            for (let i = 0; i < rocks.length; i++) {
                const r = rocks[i];
                const rx = r.u * w;
                const ry = wrap(r.v * padH + tick * r.speedY, padH) - 40;
                const rot = r.rot0 + tick * r.rotSpeed;
                const sprite = getRockSprite(r);
                ctx.save();
                ctx.globalAlpha = r.layer === 1 ? 0.45 : (r.layer === 2 ? 0.65 : 0.8);
                drawSprite(ctx, sprite, rx, ry, rot);
                ctx.restore();
            }
        },
        resize() {},
    };
}

// ---------------------------------------------------------------------------
// Sector 3: CIRCUIT CITY
// PCB traces, IC chips baked to a scrolling tile + glowing data pulses
// ---------------------------------------------------------------------------
export function createCircuitCityTheme(seed = 404) {
    const rng = createRng(seed);
    let tick = 0;

    const traces = Array.from({ length: 18 }, () => {
        const u1 = rng.range(0.06, 0.94);
        const u2 = Math.max(0.06, Math.min(0.94, u1 + rng.range(-0.28, 0.28)));
        const vStart = rng.range(0, 0.9);
        const vMid = Math.min(0.95, vStart + rng.range(0.06, 0.18));
        const vEnd = Math.min(0.98, vMid + rng.range(0.08, 0.22));
        return {
            u1,
            u2,
            vStart,
            vMid,
            vEnd,
            color: rng.pick([PALETTE.electricCyan, PALETTE.toxicGreen, PALETTE.hotPink]),
            speed: rng.range(0.004, 0.01),
            phase: rng.next(),
        };
    });

    const chips = Array.from({ length: 5 }, (_, i) => ({
        u: 0.18 + ((i * 0.31) % 0.68),
        v: 0.12 + i * 0.18,
        w: rng.range(36, 54),
        h: rng.range(24, 38),
    }));

    function getPcbTile(w, h) {
        const tw = Math.max(240, Math.round(w));
        const th = Math.max(240, Math.round(h));
        return getSprite(`circuit-tile-${seed}-${tw}x${th}`, tw, th, (g) => {
            g.fillStyle = '#080B1A';
            g.fillRect(0, 0, tw, th);

            // Subtle grid dots
            g.fillStyle = 'rgba(34, 240, 255, 0.07)';
            const step = 32;
            for (let x = step / 2; x < tw; x += step) {
                for (let y = step / 2; y < th; y += step) {
                    g.fillRect(x, y, 1.5, 1.5);
                }
            }

            // Copper/neon traces
            g.lineWidth = 2;
            traces.forEach(tr => {
                g.strokeStyle = 'rgba(34, 240, 255, 0.16)';
                const x1 = tr.u1 * tw;
                const x2 = tr.u2 * tw;
                const y1 = tr.vStart * th;
                const y2 = tr.vMid * th;
                const y3 = tr.vEnd * th;

                g.beginPath();
                g.moveTo(x1, y1);
                g.lineTo(x1, y2);
                g.lineTo(x2, y2);
                g.lineTo(x2, y3);
                g.stroke();

                // Via pads at ends
                g.fillStyle = 'rgba(124, 255, 79, 0.25)';
                g.beginPath();
                g.arc(x1, y1, 3, 0, Math.PI * 2);
                g.arc(x2, y3, 3, 0, Math.PI * 2);
                g.fill();
            });

            // IC Chips
            chips.forEach(ch => {
                const cx = ch.u * tw;
                const cy = ch.v * th;
                // Pins
                g.fillStyle = 'rgba(255, 228, 94, 0.35)';
                for (let p = -ch.h / 2 + 4; p <= ch.h / 2 - 4; p += 6) {
                    g.fillRect(cx - ch.w / 2 - 4, cy + p - 1, 4, 2);
                    g.fillRect(cx + ch.w / 2, cy + p - 1, 4, 2);
                }
                // Body
                g.fillStyle = '#121830';
                g.strokeStyle = 'rgba(157, 77, 255, 0.4)';
                g.lineWidth = 1.5;
                g.fillRect(cx - ch.w / 2, cy - ch.h / 2, ch.w, ch.h);
                g.strokeRect(cx - ch.w / 2, cy - ch.h / 2, ch.w, ch.h);
            });
        });
    }

    return {
        name: 'CIRCUIT CITY',
        traces,
        update(dt = 1) {
            tick += dt;
        },
        draw(ctx, w, h) {
            const tile = getPcbTile(w, h);
            const scroll = wrap(tick * 0.6, h);
            ctx.drawImage(tile.canvas, 0, scroll - h, w, h);
            ctx.drawImage(tile.canvas, 0, scroll, w, h);

            // Travelling data pulses along traces
            for (let i = 0; i < traces.length; i++) {
                const tr = traces[i];
                const prog = (tr.phase + tick * tr.speed) % 1;
                const x1 = tr.u1 * w;
                const x2 = tr.u2 * w;
                const y1 = tr.vStart * h;
                const y2 = tr.vMid * h;
                const y3 = tr.vEnd * h;

                let px, py;
                if (prog < 0.33) {
                    const t = prog / 0.33;
                    px = x1;
                    py = y1 + (y2 - y1) * t;
                } else if (prog < 0.66) {
                    const t = (prog - 0.33) / 0.33;
                    px = x1 + (x2 - x1) * t;
                    py = y2;
                } else {
                    const t = (prog - 0.66) / 0.34;
                    px = x2;
                    py = y2 + (y3 - y2) * t;
                }
                py = wrap(py + scroll, h);

                ctx.fillStyle = tr.color;
                ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
            }
        },
        resize() {},
    };
}

// ---------------------------------------------------------------------------
// Sector 4: CANDY COSMOS
// Pastel-neon swirls, sprinkle stars, frosted donut & cherry planets
// ---------------------------------------------------------------------------
export function createCandyCosmosTheme(seed = 505) {
    const rng = createRng(seed);
    let tick = 0;

    const sprinkleColors = [PALETTE.hotPink, PALETTE.electricCyan, PALETTE.laserYellow, PALETTE.toxicGreen, '#FFB3E6'];
    const sprinkles = Array.from({ length: 55 }, () => ({
        u: rng.next(),
        v: rng.next(),
        angle: rng.range(0, Math.PI),
        speed: rng.range(0.25, 0.85),
        color: rng.pick(sprinkleColors),
    }));

    function getDonutSprite() {
        const size = 96;
        return getSprite(`candy-donut-${seed}`, size, size, (g) => {
            const cx = size / 2;
            const cy = size / 2;
            const outerR = 36;
            const innerR = 13;

            // Dough ring with dark outline
            g.fillStyle = PALETTE.outline;
            g.beginPath();
            g.arc(cx, cy, outerR + 2.5, 0, Math.PI * 2);
            g.arc(cx, cy, innerR - 2.5, 0, Math.PI * 2, true);
            g.fill();

            g.fillStyle = '#F59E0B';
            g.beginPath();
            g.arc(cx, cy, outerR, 0, Math.PI * 2);
            g.arc(cx, cy, innerR, 0, Math.PI * 2, true);
            g.fill();

            // Pink frosting ring
            g.fillStyle = PALETTE.hotPink;
            g.beginPath();
            g.arc(cx, cy, outerR - 3, 0, Math.PI * 2);
            g.arc(cx, cy, innerR + 3, 0, Math.PI * 2, true);
            g.fill();

            // Frosting sprinkles
            const spRng = createRng(seed + 19);
            for (let i = 0; i < 14; i++) {
                const ang = (i / 14) * Math.PI * 2;
                const r = spRng.range(innerR + 7, outerR - 7);
                g.save();
                g.translate(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
                g.rotate(ang + 0.5);
                g.fillStyle = spRng.pick([PALETTE.electricCyan, PALETTE.laserYellow, PALETTE.toxicGreen, PALETTE.starWhite]);
                g.fillRect(-3.5, -1.5, 7, 3);
                g.restore();
            }
        });
    }

    function getCherrySprite() {
        const size = 84;
        return getSprite(`candy-cherry-${seed}`, size, size, (g) => {
            // Stems
            g.strokeStyle = PALETTE.toxicGreen;
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(28, 52);
            g.quadraticCurveTo(38, 20, 48, 14);
            g.moveTo(56, 54);
            g.quadraticCurveTo(52, 24, 48, 14);
            g.stroke();

            // Twin cherry orbs
            [[28, 56, 15], [56, 58, 14]].forEach(([cx, cy, r]) => {
                g.fillStyle = PALETTE.outline;
                g.beginPath();
                g.arc(cx, cy, r + 2, 0, Math.PI * 2);
                g.fill();

                g.fillStyle = '#FF1E56';
                g.beginPath();
                g.arc(cx, cy, r, 0, Math.PI * 2);
                g.fill();

                // Glossy highlight arc
                g.strokeStyle = PALETTE.starWhite;
                g.lineWidth = 2;
                g.beginPath();
                g.arc(cx - 3, cy - 3, r * 0.55, Math.PI * 0.9, Math.PI * 1.55);
                g.stroke();
            });
        });
    }

    return {
        name: 'CANDY COSMOS',
        sprinkles,
        update(dt = 1) {
            tick += dt;
        },
        draw(ctx, w, h) {
            // Deep cotton-candy dusk gradient (kept dark for bullet readability)
            const grad = ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, '#14072B');
            grad.addColorStop(0.5, '#220A3D');
            grad.addColorStop(1, '#120624');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);

            // Pill-shaped sprinkle stars
            for (let i = 0; i < sprinkles.length; i++) {
                const s = sprinkles[i];
                const sx = s.u * w;
                const sy = wrap(s.v * h + tick * s.speed, h);
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(s.angle);
                ctx.globalAlpha = 0.7;
                ctx.fillStyle = s.color;
                ctx.fillRect(-3.5, -1.5, 7, 3);
                ctx.restore();
            }

            // Drifting frosted donut & twin-cherry planets
            const cycleH = h + 200;
            const donutY = wrap(120 + tick * 0.35, cycleH) - 100;
            const cherryY = wrap(380 + tick * 0.45, cycleH) - 100;
            ctx.save();
            ctx.globalAlpha = 0.72;
            drawSprite(ctx, getDonutSprite(), w * 0.26, donutY, tick * 0.005);
            drawSprite(ctx, getCherrySprite(), w * 0.74, cherryY, Math.sin(tick * 0.02) * 0.15);
            ctx.restore();
        },
        resize() {},
    };
}

// ---------------------------------------------------------------------------
// Sector 5: HYPERSPACE WARP
// Radial speed streaks zooming outward from center (also used for transitions)
// ---------------------------------------------------------------------------
export function createHyperspaceTheme(seed = 606) {
    const rng = createRng(seed);
    let tick = 0;
    const streaks = Array.from({ length: 64 }, () => ({
        angle: rng.range(0, Math.PI * 2),
        distOffset: rng.next(),
        speed: rng.range(0.012, 0.028),
        color: rng.pick([PALETTE.electricCyan, PALETTE.hotPink, PALETTE.starWhite, PALETTE.laserYellow]),
        width: rng.chance(0.35) ? 2.2 : 1.3,
    }));

    return {
        name: 'HYPERSPACE WARP',
        streaks,
        update(dt = 1) {
            tick += dt;
        },
        draw(ctx, w, h, intensity = 1) {
            if (intensity >= 1) {
                ctx.fillStyle = PALETTE.bgDeep;
                ctx.fillRect(0, 0, w, h);
            } else {
                ctx.fillStyle = `rgba(11, 6, 32, ${0.35 * intensity})`;
                ctx.fillRect(0, 0, w, h);
            }

            const cx = w * 0.5;
            const cy = h * 0.45;
            const maxR = Math.hypot(w, h) * 0.65;

            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, intensity));
            for (let i = 0; i < streaks.length; i++) {
                const st = streaks[i];
                const t = (st.distOffset + tick * st.speed) % 1;
                const r0 = Math.pow(t, 2) * maxR;
                const r1 = Math.min(maxR, r0 + (18 + t * 65) * (0.5 + intensity * 0.5));
                const cos = Math.cos(st.angle);
                const sin = Math.sin(st.angle);

                ctx.strokeStyle = st.color;
                ctx.lineWidth = st.width;
                ctx.beginPath();
                ctx.moveTo(cx + cos * r0, cy + sin * r0);
                ctx.lineTo(cx + cos * r1, cy + sin * r1);
                ctx.stroke();
            }
            ctx.restore();
        },
        resize() {},
    };
}
