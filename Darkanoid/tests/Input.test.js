import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Input, TOUCH_GAIN } from '../js/Input.js';
import { Paddle } from '../js/Paddle.js';

describe('Input (Pointer Events & Relative Touch Drag)', () => {
    let viewMock;
    let input;

    beforeEach(() => {
        viewMock = {
            width: 400,
            height: 600,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 600 })
        };
        input = new Input(viewMock);
    });

    it('accumulates relative paddleDeltaX on touch pointermove with TOUCH_GAIN', () => {
        input._pointerDownHandler({
            pointerId: 1,
            pointerType: 'touch',
            clientX: 100,
            clientY: 500,
            target: null
        });

        input._pointerMoveHandler({
            pointerId: 1,
            pointerType: 'touch',
            clientX: 150,
            clientY: 500
        });

        expect(input.paddleDeltaX).toBeCloseTo(50 * TOUCH_GAIN, 3);
        expect(input.pointerX).toBeNull();

        const paddle = new Paddle(viewMock);
        const initialX = paddle.x;
        paddle.update(input);
        expect(paddle.x).toBeCloseTo(initialX + 50 * TOUCH_GAIN, 3);
        expect(input.paddleDeltaX).toBe(0);
    });

    it('keeps mouse pointer movement absolute', () => {
        input._pointerMoveHandler({
            pointerId: 2,
            pointerType: 'mouse',
            clientX: 260,
            clientY: 300
        });

        expect(input.pointerX).toBe(260);
        expect(input.paddleDeltaX).toBe(0);
    });

    it('triggers onSwipeUp when touch pointer moves up past threshold quickly', () => {
        const swipeSpy = vi.fn();
        input.onSwipeUp = swipeSpy;

        input._pointerDownHandler({
            pointerId: 5,
            pointerType: 'touch',
            clientX: 200,
            clientY: 520,
            target: null
        });

        input._pointerUpHandler({
            pointerId: 5,
            pointerType: 'touch',
            clientX: 200,
            clientY: 420
        });

        expect(swipeSpy).toHaveBeenCalledTimes(1);
    });

    it('ignores pointerdown on interactive button elements so buttons do not hijack drag', () => {
        const buttonEl = document.createElement('button');
        input._pointerDownHandler({
            pointerId: 9,
            pointerType: 'touch',
            clientX: 100,
            clientY: 500,
            target: buttonEl
        });

        expect(input.drive).toBeNull();
    });
});
