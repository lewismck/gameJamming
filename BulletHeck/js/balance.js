// Central gameplay tuning table.
// Every gameplay number that we expect to tune lives here so balance passes
// touch one file. Values can be overridden at runtime for play-testing via:
//   ?tune=player.maxSpeed:7,drops.baseChance:0.1
// Later "fun" steps add their own sections (touch, pickups, pacing, caps...).

const DEFAULTS = {
    player: {
        accel: 0.6,
        maxSpeed: 6,
        friction: 0.92,
        iframes: 60,
        baseHp: 3,
        bulletCooldown: 12,
        analogSteer: 0.25,
    },
    touch: {
        deadZone: 0.12,
        curve: 1.6,
        dragRadiusMultiplier: 1.4,
        floatingOrigin: true,
    },
    pickups: {
        magnetRadius: 80,
        magnetPull: 0.55,
        magnetMaxSpeed: 6.5,
        collectPadding: 6,
        fallSpeed: 0.75,
        maxOnScreen: 2,
    },
    spawn: {
        baseInterval: 150,     // frames between spawns at difficulty 0
        minInterval: 50,
        rampDivisor: 300,      // interval shrinks by difficultyTimer / rampDivisor
        heavyChance: 0.25,
        burstChance: 0.20,
        horizontalChance: 0.15,
    },
    drops: {
        baseChance: {
            default: 0.05,
            heavy: 0.16,
        },
        pityStep: 0.015,
        pityGuarantee: 28,
        emergencyWindowFrames: 480,    // 8 seconds at 60fps to score a kill after hitting 1 HP
        emergencyCooldownFrames: 2400, // 40 seconds cooldown between emergency medkits
        overhealScore: 500,
    },
    graze: {
        radius: 18,            // proximity margin beyond collision boundary that triggers a graze
        score: 50,             // base score points per bullet grazed
        meterGain: 2.2,        // percentage added to HECK meter per graze (~45 grazes = 1 bomb)
        meterMax: 100,
    },
    bomb: {
        startingCharges: 1,    // bombs available at the start of each run
        maxCharges: 3,         // max stored bomb charges
        damage: 35,            // damage dealt to each enemy on screen
        iframes: 90,           // 1.5 seconds of invulnerability (90 frames at 60fps)
        bulletClearScore: 20,  // score per cleared bullet
    },
    boss: {
        firstAt: 3600,         // difficultyTimer frames before the first boss
        interval: 3600,        // extra frames between subsequent bosses
        phase2HpThreshold: 0.66,
        phase3HpThreshold: 0.33,
        phaseTransitionFrames: 45,
        rageSpeedScale: 1.35,
        rageShootIntervalMultiplier: 0.78,
        safeGapWidth: 64,      // guaranteed minimum dodging gap (in pixels) for wall patterns
        loopSpeedBonus: 0.08,  // per-loop bullet speed boost (+8%, capped at +25%)
        loopMaxBonus: 0.25,
    },
    pacing: {
        sectorSeconds: 75,     // duration of normal wave phase per sector before boss warning
        warningSeconds: 2,     // clear-out warning window before boss enters
        breatherSeconds: 6,    // post-boss calm breather before next sector starts
        wavePushSeconds: 10,   // high-pressure part of each sawtooth wave
        waveLullSeconds: 4,    // brief breathing room within each wave cycle
        baseIntensity: 0.18,
        sectorStep: 0.13,
        sectorRamp: 0.12,
        pushBonus: 0.08,
        lullRelief: -0.10,
        adaptiveMin: -0.12,
        adaptiveMax: 0.10,
        noHitSecondsForPush: 30,
        baseBudgetPerSec: 1.15,
        intensityBudgetScale: 2.35,
        maxStoredBudget: 10,
    },
    caps: {
        enemyBulletsMin: 110,
        enemyBulletsMax: 260,
    },
    enemies: {
        diverTelegraphFrames: 36,  // 0.6s warning flash before Squiddo dashes
        diverDashSpeed: 6.2,
        sniperAimFrames: 36,       // 0.6s laser sight telegraph before Saucy fires
        sniperBulletSpeed: 6.5,
        mineSpeedY: 0.55,
        swarmSizeScale: 0.72,
    },
};

function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

export const BALANCE = deepClone(DEFAULTS);

export function getBalanceDefaults() {
    return deepClone(DEFAULTS);
}

/** Restore BALANCE to defaults in place (keeps object identity for importers). */
export function resetBalance() {
    const fresh = deepClone(DEFAULTS);
    for (const section of Object.keys(BALANCE)) delete BALANCE[section];
    Object.assign(BALANCE, fresh);
    return BALANCE;
}

function parseValue(raw) {
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    const n = Number(raw);
    return Number.isFinite(n) ? n : raw;
}

/**
 * Set a dotted path (e.g. "player.maxSpeed") on BALANCE.
 * Only existing leaf keys can be set so typos are caught rather than silently ignored.
 */
export function setBalanceValue(path, value) {
    const parts = String(path).split('.');
    let node = BALANCE;
    for (let i = 0; i < parts.length - 1; i++) {
        node = node?.[parts[i]];
        if (!node || typeof node !== 'object') return false;
    }
    const leaf = parts[parts.length - 1];
    if (!(leaf in node) || (typeof node[leaf] === 'object' && node[leaf] !== null)) return false;
    node[leaf] = value;
    return true;
}

/** Parse and apply `?tune=a.b:1,c.d:2`. Returns list of applied paths. */
export function applyTuneOverrides(search = typeof window !== 'undefined' ? window.location.search : '') {
    const params = new URLSearchParams(search || '');
    const tune = params.get('tune');
    const applied = [];
    if (!tune) return applied;
    for (const pair of tune.split(',')) {
        const idx = pair.lastIndexOf(':');
        if (idx <= 0) continue;
        const path = pair.slice(0, idx).trim();
        const value = parseValue(pair.slice(idx + 1).trim());
        if (setBalanceValue(path, value)) {
            applied.push(path);
        } else if (typeof console !== 'undefined') {
            console.warn(`[tune] Unknown balance key: ${path}`);
        }
    }
    return applied;
}

applyTuneOverrides();
