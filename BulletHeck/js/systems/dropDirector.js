// Need-based Drop Director (Step 2)
// Replaces flat 15%->50% drop chance and automatic 30s shield timers with:
//   - Low base chance + pity counter (guaranteed drop by kill #28)
//   - On-screen pickup cap (BALANCE.pickups.maxOnScreen)
//   - State-aware weights (0 health weight at full HP; higher shield weight under heavy fire;
//     reduced duplicate weapon weights)
//   - Emergency Medkit guarantee when the player drops to 1 HP ("MEDKIT INBOUND" callout)
//   - Structured boss loot (1 heal if hurt + 1 weapon + 1 shield)

import { BALANCE } from '../balance.js';
import { on, emit } from '../events.js';

export const dropDirectorState = {
    killsSinceLastDrop: 0,
    emergencyActiveFrames: 0,
    emergencyCooldownFrames: 0,
    lastDropType: null,
};

export function resetDropDirector() {
    dropDirectorState.killsSinceLastDrop = 0;
    dropDirectorState.emergencyActiveFrames = 0;
    dropDirectorState.emergencyCooldownFrames = 0;
    dropDirectorState.lastDropType = null;
    return dropDirectorState;
}

export function stepDropDirector() {
    if (dropDirectorState.emergencyActiveFrames > 0) {
        dropDirectorState.emergencyActiveFrames--;
    }
    if (dropDirectorState.emergencyCooldownFrames > 0) {
        dropDirectorState.emergencyCooldownFrames--;
    }
}

export function triggerEmergencyMedkitWindow() {
    if (dropDirectorState.emergencyCooldownFrames > 0) return false;
    dropDirectorState.emergencyActiveFrames = BALANCE.drops.emergencyWindowFrames ?? 480;
    return true;
}

/**
 * Compute relative weights for each power-up type given current live game state.
 */
export function computeDropWeights({
    playerHealth = 3,
    playerMaxHealth = 3,
    hasShield = false,
    hasCurtainPowerUp = false,
    hasBeamPowerUp = false,
    enemyBulletCount = 0,
    bossActive = false,
    activePowerUps = [],
} = {}) {
    const safeMax = Math.max(1, playerMaxHealth);
    const missing = Math.max(0, safeMax - playerHealth);
    const missingFrac = missing / safeMax;

    // 1. Health Boost: 0 at full HP; quadratic ramp with missing HP; 4x urgency at 1 HP
    let healthBoost = 0;
    if (missing > 0) {
        healthBoost = missingFrac * missingFrac * 6;
        if (playerHealth <= 1) {
            healthBoost *= 4;
        }
        // Avoid dropping a second medkit if one is already floating on screen
        if (activePowerUps.some(p => p && p.active !== false && p.type === 'healthBoost')) {
            healthBoost *= 0.2;
        }
    }

    // 2. Shield: 0 if already shielded or a shield is already on screen; scales with bullet density & boss
    let shield = 0;
    const shieldOnScreen = activePowerUps.some(p => p && p.active !== false && p.type === 'shield');
    if (!hasShield && !shieldOnScreen) {
        const bulletPressure = Math.min(1.5, enemyBulletCount / 40);
        shield = 0.8 + bulletPressure * 1.4 + (bossActive ? 0.9 : 0);
    }

    // 3. Weapons: higher when unpowered; x0.3 for whichever weapon is currently active
    const anyWeaponActive = Boolean(hasCurtainPowerUp || hasBeamPowerUp);
    const baseWeapon = anyWeaponActive ? 1.0 : 1.7;
    const curtainShot = baseWeapon * (hasCurtainPowerUp ? 0.3 : 1);
    const beamWeapon = baseWeapon * (hasBeamPowerUp ? 0.3 : 1);

    return {
        healthBoost,
        shield,
        curtainShot,
        beamWeapon,
    };
}

export function pickWeightedDropType(weights, rng = Math.random) {
    const entries = Object.entries(weights).filter(([, w]) => w > 0);
    if (entries.length === 0) return 'curtainShot';
    const total = entries.reduce((acc, [, w]) => acc + w, 0);
    let r = rng() * total;
    for (const [type, weight] of entries) {
        r -= weight;
        if (r <= 0) return type;
    }
    return entries[entries.length - 1][0];
}

/**
 * Decide whether a non-boss enemy kill should spawn a power-up and which type.
 * Updates pity & emergency counters in `dropDirectorState`.
 *
 * @returns {{ shouldDrop: boolean, type: string|null, emergency: boolean, chance: number }}
 */
export function evaluateEnemyDrop({
    enemyType = 'default',
    playerHealth = 3,
    playerMaxHealth = 3,
    hasShield = false,
    hasCurtainPowerUp = false,
    hasBeamPowerUp = false,
    enemyBulletCount = 0,
    bossActive = false,
    activePowerUps = [],
    rng = Math.random,
} = {}) {
    const livePickups = activePowerUps.filter(p => p && p.active !== false);
    const maxOnScreen = BALANCE.pickups.maxOnScreen ?? 2;

    // Emergency medkit bypasses roll when player is at 1 HP and within emergency window
    const isEmergency = (
        playerHealth <= 1 &&
        playerHealth > 0 &&
        dropDirectorState.emergencyActiveFrames > 0 &&
        dropDirectorState.emergencyCooldownFrames <= 0 &&
        !livePickups.some(p => p.type === 'healthBoost')
    );

    if (isEmergency) {
        dropDirectorState.killsSinceLastDrop = 0;
        dropDirectorState.emergencyActiveFrames = 0;
        dropDirectorState.emergencyCooldownFrames = BALANCE.drops.emergencyCooldownFrames ?? 2400;
        dropDirectorState.lastDropType = 'healthBoost';
        return { shouldDrop: true, type: 'healthBoost', emergency: true, chance: 1 };
    }

    const baseMap = BALANCE.drops.baseChance || {};
    const base = typeof baseMap === 'number'
        ? baseMap
        : (enemyType === 'heavy' ? (baseMap.heavy ?? 0.16) : (baseMap.default ?? 0.05));
    const pityStep = BALANCE.drops.pityStep ?? 0.015;
    const pityGuarantee = BALANCE.drops.pityGuarantee ?? 28;

    const nextKills = dropDirectorState.killsSinceLastDrop + 1;
    const pityBonus = dropDirectorState.killsSinceLastDrop * pityStep;
    const chance = nextKills >= pityGuarantee ? 1 : Math.min(1, base + pityBonus);

    // Respect on-screen pickup cap: increment pity so the player isn't penalised
    if (livePickups.length >= maxOnScreen) {
        dropDirectorState.killsSinceLastDrop = nextKills;
        return { shouldDrop: false, type: null, emergency: false, chance };
    }

    const roll = rng();
    if (roll >= chance) {
        dropDirectorState.killsSinceLastDrop = nextKills;
        return { shouldDrop: false, type: null, emergency: false, chance };
    }

    const weights = computeDropWeights({
        playerHealth,
        playerMaxHealth,
        hasShield,
        hasCurtainPowerUp,
        hasBeamPowerUp,
        enemyBulletCount,
        bossActive,
        activePowerUps: livePickups,
    });
    const type = pickWeightedDropType(weights, rng);

    dropDirectorState.killsSinceLastDrop = 0;
    dropDirectorState.lastDropType = type;
    return { shouldDrop: true, type, emergency: false, chance };
}

/**
 * Structured boss loot table:
 * - Slot 1: `healthBoost` if the player is missing HP, otherwise the off-weapon
 * - Slot 2: weapon (`curtainShot` or `beamWeapon`, favouring whichever is not active)
 * - Slot 3: `shield` (or a weapon if already shielded)
 */
export function computeBossDrops({
    playerHealth = 3,
    playerMaxHealth = 3,
    hasShield = false,
    hasCurtainPowerUp = false,
    hasBeamPowerUp = false,
    rng = Math.random,
} = {}) {
    const drops = [];
    const primaryWeapon = hasCurtainPowerUp
        ? 'beamWeapon'
        : (hasBeamPowerUp ? 'curtainShot' : (rng() < 0.5 ? 'curtainShot' : 'beamWeapon'));
    const secondaryWeapon = primaryWeapon === 'curtainShot' ? 'beamWeapon' : 'curtainShot';

    if (playerHealth < playerMaxHealth) {
        drops.push('healthBoost');
    } else {
        drops.push(secondaryWeapon);
    }

    drops.push(primaryWeapon);
    drops.push(hasShield ? secondaryWeapon : 'shield');
    return drops;
}

const onGameStart = () => resetDropDirector();
const onPlayerHit = ({ health } = {}) => {
    if (health === 1) {
        triggerEmergencyMedkitWindow();
    }
};

export function initDropDirectorEvents() {
    on('game:start', onGameStart);
    on('player:hit', onPlayerHit);
}
