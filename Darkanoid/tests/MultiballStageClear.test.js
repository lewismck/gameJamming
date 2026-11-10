import { describe, it, expect, beforeEach } from 'vitest';
import { Game } from '../js/Game.js';
import { BRICK_COLUMN_COUNT, BRICK_ROW_COUNT } from '../js/Config.js';

describe('Multiball Stage Clear Regression', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <div id="cabinet">
                <header id="marquee"><h1>DARKANOID</h1></header>
                <main id="screen">
                    <div id="hud">
                        <span id="hud-score">000000</span>
                        <span id="hud-stage">STAGE 01</span>
                        <span id="hud-combo">x1</span>
                        <div id="hud-lives"></div>
                    </div>
                    <canvas id="game-canvas" width="400" height="600"></canvas>
                    <div id="screens" class="screens-layer"></div>
                    <div class="crt-overlay glass-overlay"></div>
                </main>
                <footer id="deck">
                    <div id="deck-hint"></div>
                    <div id="deck-serve-controls">
                        <button id="btn-angle-left"></button>
                        <button id="btn-launch"></button>
                        <button id="btn-angle-right"></button>
                    </div>
                </footer>
            </div>
        `;
    });

    it('does not crash when the final brick of a stage is cleared while multiple balls are in play', () => {
        const game = new Game();
        game.startGame();
        game.loop.stop(); // Step manually

        // Clear all bricks except one target brick at [0][0]
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                game.bricks.bricks[c][r].status = 0;
            }
        }
        const lastBrick = game.bricks.bricks[0][0];
        lastBrick.status = 1;
        lastBrick.x = 100;
        lastBrick.y = 100;
        game.bricks.brickWidth = 50;

        // Launch primary ball and trigger multiball so 3 balls are active
        game.balls[0].onPaddle = false;
        game.balls[0].x = 200;
        game.balls[0].y = 300;
        game.triggerMultiball(200, 300);
        expect(game.balls.length).toBe(3);

        // Place the last ball in the array (visited first in the reverse loop, i = 2)
        // directly heading into the final brick
        const clearingBall = game.balls[2];
        clearingBall.x = 125;
        clearingBall.y = 108;
        clearingBall.dx = 0;
        clearingBall.dy = 2;

        // Previously this threw: TypeError: Cannot read properties of undefined (reading 'update')
        // when the loop continued to i = 1 after resetBall() shrank game.balls to length 1
        expect(() => game.update()).not.toThrow();

        expect(game.gameState.level).toBe(2);
        expect(game.balls.length).toBe(1);
        expect(game.balls[0].onPaddle).toBe(true);
        expect(game.bricks.countActiveBricks()).toBeGreaterThan(0);
    });
});
