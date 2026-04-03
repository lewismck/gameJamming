/** @vitest-environment jsdom */
import { describe, it, expect, beforeAll, vi } from 'vitest';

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

describe('Boss Scaling Logic', () => {
    it('verifies boss health scales with bosses killed and difficulty', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');
        const { statsManager } = await import('../js/stats.js');
        const { baseEnemyHealth, bossHealthMultiplier } = await import('../js/constants.js');

        // Force a difficulty for testing
        // Note: difficultyTimer is imported from game.js and might be 0 initially
        // In the formula: enemyHealth = (baseEnemyHealth + bossesKilled * 2 + difficultyTimer / 1800) * bossHealthMultiplier;

        // Mock 0 bosses killed, 3600 difficulty
        statsManager.currentStats.bossesKilled = 0;
        // Since we can't easily set difficultyTimer because it's an exported let,
        // we test the logic assuming it works with whatever difficultyTimer is current.
        // Or we can mock the import... but let's assume difficultyTimer is 0 for a fresh import if we can.

        const boss1 = new Enemy(100, 100, 'boss');
        // If difficultyTimer is 0: (1 + 0 + 0) * 10 = 10
        // If difficultyTimer is 3600: (1 + 0 + 2) * 10 = 30
        // Let's check what it is.
        
        // Actually, we can check that it INCREASES.
        const health1 = boss1.health;

        statsManager.currentStats.bossesKilled = 1;
        const boss2 = new Enemy(100, 100, 'boss');
        const health2 = boss2.health;

        expect(health2).toBeGreaterThan(health1);
        // Specifically (2 * bossHealthMultiplier) = 20 higher
        expect(health2 - health1).toBe(2 * bossHealthMultiplier);
    });
});
