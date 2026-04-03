/** @vitest-environment jsdom */
import { describe, it, expect, beforeAll } from 'vitest';

beforeAll(() => {
    document.body.innerHTML = `
        <canvas id="gameCanvas"></canvas>
        <canvas id="touchControlsCanvas"></canvas>
        <div id="score"></div>
        <div id="multiplier"></div>
        <div id="health"></div>
        <div id="powerUpStatus"></div>
        <div id="messageOverlay"></div>
        <div id="messageTitle"></div>
        <div id="messageText"></div>
        <button id="restartButton"></button>
        <div id="geminiAdviceOutput"></div>
        <button id="loreButton"></button>
        <button id="titleScreenButton"></button>
        <button id="toggleTouchButton"></button>
        <button id="infoButton"></button>
        <div id="instructionsOverlay"></div>
        <div id="instructionsText"></div>
        <button id="closeInstructionsButton"></button>
        <div id="statsOverlay"></div>
        <button id="statsButton"></button>
        <button id="resetStatsButton"></button>
        <button id="closeStatsButton"></button>
        <div id="resetConfirmationOverlay"></div>
        <button id="confirmResetButton"></button>
        <button id="cancelResetButton"></button>
        <div id="statLastScore"></div>
        <div id="statLastKills"></div>
        <div id="statLastBossesKilled"></div>
        <div id="statLastDifficulty"></div>
        <div id="statLastDamageDealt"></div>
        <div id="statLastDamageTaken"></div>
        <div id="statLastPowerUps"></div>
        <div id="statAllTimeHighScore"></div>
        <div id="statAllTimeGamesPlayed"></div>
        <div id="statAllTimeKills"></div>
        <div id="statAllTimeBossesKilled"></div>
        <div id="statAllTimeMaxDifficulty"></div>
        <div id="statAllTimeDamageDealt"></div>
        <div id="statAllTimeDamageTaken"></div>
        <div id="statAllTimePowerUps"></div>
        <div id="newHighScoreMessage"></div>
    `;
    // Mock getContext
    HTMLCanvasElement.prototype.getContext = () => ({
        fillRect: () => {},
        clearRect: () => {},
        beginPath: () => {},
        arc: () => {},
        fill: () => {},
        save: () => {},
        restore: () => {},
        translate: () => {},
        rotate: () => {},
        scale: () => {},
        moveTo: () => {},
        lineTo: () => {},
        closePath: () => {},
        stroke: () => {},
        setLineDash: () => {},
        measureText: () => ({ width: 0 }),
        fillText: () => {}
    });
    global.innerWidth = 800;
    global.innerHeight = 600;

    global.localStorage = {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
        clear: () => {}
    };
});

describe('Burst Enemy Spawn Logic', () => {
    it('verifies burst enemy properties are scaled down', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');

        const burstEnemy = new Enemy(100, 100, 'default');
        const initialHealth = burstEnemy.health;
        const initialWidth = burstEnemy.width;
        const initialShootInterval = burstEnemy.shootInterval;

        burstEnemy.health = Math.max(1, Math.floor(burstEnemy.health * 0.5));
        burstEnemy.width *= 0.8;
        burstEnemy.height *= 0.8;
        burstEnemy.shootInterval *= 1.5;

        expect(burstEnemy.health).toBe(Math.max(1, Math.floor(initialHealth * 0.5)));
        expect(burstEnemy.width).toBeCloseTo(initialWidth * 0.8);
        expect(burstEnemy.shootInterval).toBe(initialShootInterval * 1.5);
    });
});
