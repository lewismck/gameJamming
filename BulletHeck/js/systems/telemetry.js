// Per-run gameplay telemetry. Feeds the ?debug=director overlay and the
// headless balance simulations in tests/helpers/simulate.js.
import { on } from '../events.js';

function emptyRun() {
    return {
        frames: 0,
        kills: 0,
        bossesKilled: 0,
        hits: 0,
        damageTaken: 0,
        drops: { total: 0, byType: {} },
        dropsAtFullHp: { healthBoost: 0 },
        collected: 0,
        peakEnemyBullets: 0,
        peakEnemies: 0,
        grazes: 0,
        bombsUsed: 0,
    };
}

export const telemetry = { run: emptyRun() };

export function resetTelemetry() {
    telemetry.run = emptyRun();
    return telemetry.run;
}

/** Called once per simulated/played frame with live entity counts. */
export function sampleTelemetry({ enemyBullets = 0, enemies = 0 } = {}) {
    const r = telemetry.run;
    r.frames++;
    if (enemyBullets > r.peakEnemyBullets) r.peakEnemyBullets = enemyBullets;
    if (enemies > r.peakEnemies) r.peakEnemies = enemies;
}

// Stable handler references: the event bus stores listeners in a Set, so
// calling initTelemetryEvents() repeatedly (or after clearEvents()) is safe.
const onStart = () => resetTelemetry();
const onKilled = ({ type } = {}) => {
    telemetry.run.kills++;
    if (type === 'boss') telemetry.run.bossesKilled++;
};
const onHit = () => {
    telemetry.run.hits++;
    telemetry.run.damageTaken++;
};
const onSpawned = ({ type, playerHealth, playerMaxHealth } = {}) => {
    const d = telemetry.run.drops;
    d.total++;
    d.byType[type] = (d.byType[type] || 0) + 1;
    if (type === 'healthBoost' && playerHealth >= playerMaxHealth) {
        telemetry.run.dropsAtFullHp.healthBoost++;
    }
};
const onCollected = () => { telemetry.run.collected++; };
const onGraze = () => { telemetry.run.grazes++; };
const onBomb = () => { telemetry.run.bombsUsed++; };

export function initTelemetryEvents() {
    on('game:start', onStart);
    on('enemy:killed', onKilled);
    on('player:hit', onHit);
    on('powerup:spawned', onSpawned);
    on('powerup:collected', onCollected);
    on('graze:triggered', onGraze);
    on('bomb:activated', onBomb);
}
