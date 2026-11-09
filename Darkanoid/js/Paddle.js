import { PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_BOTTOM_GAP } from './Config.js';

export class Paddle {
    constructor(canvas, bottomGap = PADDLE_BOTTOM_GAP) {
        this.canvas = canvas;
        this.width = PADDLE_WIDTH;
        this.height = PADDLE_HEIGHT;
        this.bottomGap = bottomGap;
        this.x = (this.canvas.width - this.width) / 2;
        this.dx = 0;
    }

    setWidth(newWidth) {
        this.width = newWidth;
    }

    reset() {
        this.x = (this.canvas.width - this.width) / 2;
        this.dx = 0;
    }

    update(input) {
        const oldX = this.x;

        // Pointer/Touch movement (Absolute)
        if (input.pointerX !== null && input.pointerX !== undefined) {
            this.x = input.pointerX - this.width / 2;
            input.pointerX = null;
        }

        // Relative drag movement (Touch delta)
        if (input.paddleDeltaX) {
            this.x += input.paddleDeltaX;
            input.paddleDeltaX = 0;
        }

        // Keyboard movement (Relative)
        if (input.keys && input.keys.right && this.x < this.canvas.width - this.width) {
            this.x += 7;
        } else if (input.keys && input.keys.left && this.x > 0) {
            this.x -= 7;
        }

        // Clamp
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > this.canvas.width) this.x = this.canvas.width - this.width;

        this.dx = this.x - oldX;
    }

    draw(ctx) {
        const y = this.getY();
        const radius = 10;

        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(this.x, y, this.width, this.height, radius);
        } else {
            ctx.moveTo(this.x + radius, y);
            ctx.lineTo(this.x + this.width - radius, y);
            ctx.quadraticCurveTo(this.x + this.width, y, this.x + this.width, y + radius);
            ctx.lineTo(this.x + this.width, y + this.height - radius);
            ctx.quadraticCurveTo(this.x + this.width, y + this.height, this.x + this.width - radius, y + this.height);
            ctx.lineTo(this.x + radius, y + this.height);
            ctx.quadraticCurveTo(this.x, y + this.height, this.x, y + this.height - radius);
            ctx.lineTo(this.x, y + radius);
            ctx.quadraticCurveTo(this.x, y, this.x + radius, y);
        }

        const gradient = ctx.createLinearGradient(this.x, y, this.x, y + this.height);
        gradient.addColorStop(0, '#ade0e0ff');
        gradient.addColorStop(1, '#007a7a');

        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.restore();
    }

    getY() {
        return this.canvas.height - this.bottomGap - this.height;
    }
}
