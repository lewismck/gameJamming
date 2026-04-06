import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Bricks } from '../js/Bricks.js';
import { EventEmitter } from '../js/EventEmitter.js';
import { BRICK_COLUMN_COUNT, BRICK_ROW_COUNT, BRICK_HEIGHT } from '../js/Config.js';

describe('Bricks', () => {
    let canvasMock;
    let eventEmitter;
    let bricks;

    beforeEach(() => {
        canvasMock = { width: 800, height: 600 };
        eventEmitter = new EventEmitter();
        bricks = new Bricks(canvasMock, eventEmitter);
    });

    it('initializes grid correctly on setup', () => {
        expect(bricks.bricks.length).toBe(BRICK_COLUMN_COUNT);
        expect(bricks.bricks[0].length).toBe(BRICK_ROW_COUNT);
    });

    it('emits brickHit when hit by ball', () => {
        const hitSpy = vi.fn();
        eventEmitter.on('brickHit', hitSpy);

        // Reset to full pattern
        vi.spyOn(Math, 'random').mockReturnValue(0.8); // 0.8 > 0.7 means 'FULL' pattern
        bricks.reset();

        // Place ball exactly where a brick is
        bricks.bricks[0][0].x = 100;
        bricks.bricks[0][0].y = 100;
        bricks.brickWidth = 50;

        const ballMock = { x: 125, y: 110, dy: 5 };
        
        bricks.checkCollision(ballMock);

        expect(hitSpy).toHaveBeenCalledTimes(1);
        expect(bricks.bricks[0][0].status).toBe(0);
        expect(ballMock.dy).toBe(-5);
        
        // Restore mock
        vi.restoreAllMocks();
    });

    it('emits allClear when no active bricks remain', () => {
        const clearSpy = vi.fn();
        eventEmitter.on('allClear', clearSpy);

        // Make all bricks inactive except one
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                bricks.bricks[c][r].status = 0;
            }
        }
        bricks.bricks[0][0].status = 1;
        bricks.bricks[0][0].x = 100;
        bricks.bricks[0][0].y = 100;
        bricks.brickWidth = 50;

        const ballMock = { x: 125, y: 110, dy: 5 };
        bricks.checkCollision(ballMock);

        expect(clearSpy).toHaveBeenCalledTimes(1);
    });

    it('triggers explosions for bomb bricks', () => {
        const hitSpy = vi.fn();
        eventEmitter.on('brickHit', hitSpy);

        // Make a 3x3 grid active around (1,1)
        for (let c = 0; c <= 2; c++) {
            for (let r = 0; r <= 2; r++) {
                bricks.bricks[c][r].status = 1;
            }
        }

        // Make (1,1) a bomb
        bricks.bricks[1][1].isBomb = true;

        bricks.triggerExplosion(1, 1);

        // It should destroy the 8 surrounding bricks (the center one should already be destroyed before calling this)
        expect(hitSpy).toHaveBeenCalledTimes(8);
        for (let c = 0; c <= 2; c++) {
            for (let r = 0; r <= 2; r++) {
                if (c === 1 && r === 1) continue;
                expect(bricks.bricks[c][r].status).toBe(0);
            }
        }
    });

    it('emits brickHit with isMultiball true when a multiball brick is destroyed', () => {
        const hitSpy = vi.fn();
        eventEmitter.on('brickHit', hitSpy);

        bricks.bricks[0][0].status = 1;
        bricks.bricks[0][0].isMultiball = true;
        bricks.brickWidth = 50;
        
        bricks.destroyBrick(0, 0);

        expect(hitSpy).toHaveBeenCalledTimes(1);
        const hitInfo = hitSpy.mock.calls[0][0];
        expect(hitInfo.isMultiball).toBe(true);
        expect(bricks.bricks[0][0].status).toBe(0);
    });
});
