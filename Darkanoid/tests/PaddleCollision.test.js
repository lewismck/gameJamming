import { describe, it, expect } from 'vitest';
import { Paddle } from '../js/Paddle.js';
import { Ball } from '../js/Ball.js';
import { resolvePaddleBallCollision } from '../js/Game.js';
import { BALL_RADIUS, PADDLE_BOTTOM_GAP, PADDLE_HEIGHT } from '../js/Config.js';

describe('Raised Paddle & Floor Collision', () => {
    it('positions the paddle above PADDLE_BOTTOM_GAP and rests the ball on top of it', () => {
        const view = { width: 400, height: 600 };
        const paddle = new Paddle(view);
        const ball = new Ball(view);

        expect(paddle.getY()).toBe(600 - PADDLE_BOTTOM_GAP - PADDLE_HEIGHT);

        ball.update(paddle, { keys: {} });
        expect(ball.y).toBe(paddle.getY() - BALL_RADIUS);
    });

    it('bounces the ball when it hits the raised paddle', () => {
        const view = { width: 400, height: 600 };
        const paddle = new Paddle(view);
        const ball = new Ball(view);
        ball.onPaddle = false;
        ball.x = paddle.x + paddle.width / 2;
        ball.dy = 6;
        ball.dx = 2;
        ball.y = paddle.getY() - BALL_RADIUS + 2; // crossing top edge

        const result = resolvePaddleBallCollision(ball, paddle, view.height);
        expect(result).toBe('paddle');
        expect(ball.dy).toBeLessThan(0);
        expect(ball.y).toBe(paddle.getY() - BALL_RADIUS - 1);
    });

    it('does not mark a missed ball as lost until it crosses the bottom of the screen', () => {
        const view = { width: 400, height: 600 };
        const paddle = new Paddle(view);
        const ball = new Ball(view);
        ball.onPaddle = false;
        ball.x = 10; // far left of centered paddle
        ball.dy = 5;

        // Passing paddle Y in the gap zone -> still visible, not lost yet
        ball.y = paddle.getY() + PADDLE_HEIGHT + 4;
        expect(resolvePaddleBallCollision(ball, paddle, view.height)).toBe('none');

        // Below bottom of screen -> lost
        ball.y = view.height + BALL_RADIUS + 1;
        expect(resolvePaddleBallCollision(ball, paddle, view.height)).toBe('lost');
    });
});
