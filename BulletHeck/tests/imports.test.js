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
    // Mock window dimensions
    global.innerWidth = 800;
    global.innerHeight = 600;

    // Mock localStorage
    global.localStorage = {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
        clear: () => {}
    };
});

describe('Import Verification', () => {
    it('can import Enemy', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');
        expect(Enemy).toBeDefined();
    });

    it('can import Player', async () => {
        const { Player } = await import('../js/classes/Player.js');
        expect(Player).toBeDefined();
    });

    it('can import Bullet', async () => {
        const { Bullet } = await import('../js/classes/Bullet.js');
        expect(Bullet).toBeDefined();
    });

    it('can import input', async () => {
        const { initTouchControls } = await import('../js/input.js');
        expect(initTouchControls).toBeDefined();
    });

    it('can import playerBulletCooldown from game.js', async () => {
        const { playerBulletCooldown } = await import('../js/game.js');
        expect(playerBulletCooldown).toBeDefined();
    });

    it('can import screenFlashDuration from game.js', async () => {
        const { screenFlashDuration } = await import('../js/game.js');
        expect(screenFlashDuration).toBeDefined();
    });

    it('can import drawInstructionIcons from game.js', async () => {
        const { drawInstructionIcons } = await import('../js/game.js');
        expect(drawInstructionIcons).toBeDefined();
    });
});
