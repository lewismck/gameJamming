// Headless, seeded gameplay simulation for balance tests.
//
// Usage (inside a jsdom test):
//   const { runSimulation } = await import('./helpers/simulate.js');
//   const result = await runSimulation({ seed: 7, seconds: 300, god: true });
//
// The sim swaps Math.random for a seeded mulberry32 stream for the whole run so
// results are deterministic, drives the player with a simple dodge-and-shoot
// bot through the shared `keys` input map, and advances the game with
// stepGame() (no rendering, no requestAnimationFrame).
import { installGameDom, installCanvasMock } from './setupDom.js';
import { mulberry32 } from '../../js/render/rng.js';

let envReady = false;
function ensureEnv() {
    if (envReady) return;
    installGameDom();
    installCanvasMock();
    envReady = true;
}

const MOVE_KEYS = ['w', 'a', 's', 'd'];
const AIM_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/** Simple bot: flee nearby enemy bullets, drift to lower-middle, aim at nearest enemy. */
export function driveBot(game, keys) {
    const p = game.player;
    for (const k of [...MOVE_KEYS, ...AIM_KEYS]) keys[k] = false;
    if (!p || !p.active) return;

    const px = p.x + p.width / 2;
    const py = p.y + p.height / 2;
    let fx = 0;
    let fy = 0;

    for (const b of game.enemyBullets) {
        const dx = px - (b.x + b.width / 2);
        const dy = py - (b.y + b.height / 2);
        const d2 = dx * dx + dy * dy;
        if (d2 < 110 * 110 && d2 > 0.01) {
            const inv = 1 / d2;
            fx += dx * inv * 900;
            fy += dy * inv * 900;
        }
    }
    // Home position: lower third, centre.
    fx += ((game.gameCanvasWidthRef() / 2) - px) * 0.004;
    fy += ((game.gameCanvasHeightRef() * 0.78) - py) * 0.004;

    // Lure toward nearby pickups (lets the sim measure pickup flow).
    for (const pu of game.powerUps) {
        const dx = (pu.x + pu.width / 2) - px;
        const dy = (pu.y + pu.height / 2) - py;
        if (Math.abs(dx) < 160 && Math.abs(dy) < 160) {
            fx += Math.sign(dx) * 0.6;
            fy += Math.sign(dy) * 0.6;
        }
    }

    const t = 0.25;
    if (fx > t) keys.d = true;
    if (fx < -t) keys.a = true;
    if (fy > t) keys.s = true;
    if (fy < -t) keys.w = true;

    let nearest = null;
    let best = Infinity;
    for (const e of game.enemies) {
        const dx = (e.x + e.width / 2) - px;
        const dy = (e.y + e.height / 2) - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < best) { best = d2; nearest = { dx, dy }; }
    }
    if (nearest) {
        const ang = Math.atan2(nearest.dy, nearest.dx);
        const cx = Math.cos(ang);
        const cy = Math.sin(ang);
        if (cx > 0.38) keys.ArrowRight = true;
        if (cx < -0.38) keys.ArrowLeft = true;
        if (cy > 0.38) keys.ArrowDown = true;
        if (cy < -0.38) keys.ArrowUp = true;
    } else {
        keys.ArrowUp = true;
    }
}

/**
 * Run a deterministic headless simulation.
 * @param {object} opts
 * @param {number} [opts.seed=1]
 * @param {number} [opts.seconds=120]  simulated seconds (60 frames each)
 * @param {boolean} [opts.god=false]   player cannot die (measure pacing/drops over long runs)
 * @param {boolean} [opts.bot=true]    drive player with the dodge/shoot bot
 * @param {(game:object, frame:number)=>void} [opts.onFrame]
 * @returns {Promise<{frames:number, died:boolean, deathFrame:number|null, run:object, score:number, difficulty:number}>}
 */
export async function runSimulation({ seed = 1, seconds = 120, god = false, bot = true, onFrame } = {}) {
    ensureEnv();
    const realRandom = Math.random;
    Math.random = mulberry32(seed);
    let unsubDraft = null;
    try {
        const game = await import('../../js/game.js');
        const constants = await import('../../js/constants.js');
        const { keys } = await import('../../js/input.js');
        const { debugFlags } = await import('../../js/debug.js');
        const { telemetry } = await import('../../js/systems/telemetry.js');
        const { on } = await import('../../js/events.js');
        const { selectMod } = await import('../../js/systems/mods.js');

        unsubDraft = on('mod:draft_opened', ({ choices, player }) => {
            if (choices && choices.length > 0) {
                selectMod(choices[0].id, player);
            }
        });

        const view = {
            get player() { return game.player; },
            get enemies() { return game.enemies; },
            get enemyBullets() { return game.enemyBullets; },
            get powerUps() { return game.powerUps; },
            gameCanvasWidthRef: () => constants.gameCanvasWidth,
            gameCanvasHeightRef: () => constants.gameCanvasHeight,
        };

        const prevGod = debugFlags.god;
        debugFlags.god = god;
        game.initGame({ headless: true });

        const maxFrames = Math.round(seconds * 60);
        let frame = 0;
        let deathFrame = null;
        for (; frame < maxFrames; frame++) {
            if (bot) driveBot(view, keys);
            const alive = game.stepGame();
            if (onFrame) onFrame(view, frame);
            if (!alive) { deathFrame = frame; break; }
        }
        for (const k of [...MOVE_KEYS, ...AIM_KEYS]) keys[k] = false;
        debugFlags.god = prevGod;
        game.setGameRunning(false);

        return {
            frames: frame,
            died: deathFrame !== null,
            deathFrame,
            run: JSON.parse(JSON.stringify(telemetry.run)),
            score: game.score,
            difficulty: game.difficultyTimer,
        };
    } finally {
        if (typeof unsubDraft === 'function') unsubDraft();
        Math.random = realRandom;
    }
}
