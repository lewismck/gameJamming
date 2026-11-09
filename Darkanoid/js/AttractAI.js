export class AttractAI {
    constructor() {
        this.serveWaitTicks = 0;
        this.jitterOffset = 0;
        this.jitterTimer = 0;
    }

    reset() {
        this.serveWaitTicks = 0;
        this.jitterOffset = 0;
        this.jitterTimer = 0;
    }

    update(paddle, balls, viewWidth, launchCallback) {
        if (!paddle || !balls || balls.length === 0) return;

        // If any ball is sitting on the paddle, aim slightly and launch after ~35 ticks
        const onPaddleBall = balls.find(b => b.onPaddle);
        if (onPaddleBall) {
            this.serveWaitTicks++;
            onPaddleBall.launchAngle = -60 * (Math.PI / 180) + Math.sin(this.serveWaitTicks * 0.08) * 0.35;
            onPaddleBall.dx = onPaddleBall.speed * Math.cos(onPaddleBall.launchAngle);
            onPaddleBall.dy = onPaddleBall.speed * Math.sin(onPaddleBall.launchAngle);

            if (this.serveWaitTicks > 35 && typeof launchCallback === 'function') {
                this.serveWaitTicks = 0;
                launchCallback();
            }
            return;
        }

        this.jitterTimer++;
        if (this.jitterTimer > 45) {
            this.jitterTimer = 0;
            this.jitterOffset = (Math.random() - 0.5) * paddle.width * 0.55;
        }

        // Track the most threatening (lowest descending, or lowest overall) ball
        let targetBall = balls[0];
        for (const b of balls) {
            if (b.dy > 0 && (targetBall.dy <= 0 || b.y > targetBall.y)) {
                targetBall = b;
            }
        }

        const desiredCenter = targetBall.x + this.jitterOffset;
        const currentCenter = paddle.x + paddle.width / 2;
        const diff = desiredCenter - currentCenter;
        const maxStep = 5.2;

        const oldX = paddle.x;
        if (Math.abs(diff) > 3) {
            paddle.x += Math.sign(diff) * Math.min(Math.abs(diff) * 0.22, maxStep);
        }

        if (paddle.x < 0) paddle.x = 0;
        if (paddle.x + paddle.width > viewWidth) {
            paddle.x = Math.max(0, viewWidth - paddle.width);
        }
        paddle.dx = paddle.x - oldX;
    }
}
