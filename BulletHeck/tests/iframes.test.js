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

describe('Player I-Frames logic', () => {
    it('sets invincibilityTimer and prevents subsequent damage', async () => {
        const { initGame, setGameRunning, setGameOver } = await import('../js/game.js');
        const { Player } = await import('../js/classes/Player.js');
        
        initGame();
        setGameRunning(true);
        setGameOver(false);
        
        const player = new Player(100, 100);
        player.health = 3;
        player.invincibilityTimer = 0; // ensure no initial i-frames
        
        // Take 1 damage
        player.takeDamage(1);
        
        expect(player.health).toBe(2);
        expect(player.invincibilityTimer).toBe(60); // Check that i-frames are triggered
        
        // Take another damage while i-frames are active
        player.takeDamage(1);
        expect(player.health).toBe(2); // Health should not change
        
        // Fast forward the timer to 0
        player.invincibilityTimer = 0;
        
        // Take damage after i-frames expire
        player.takeDamage(1);
        expect(player.health).toBe(1);
        expect(player.invincibilityTimer).toBe(60); // Timer resets
    });
});
