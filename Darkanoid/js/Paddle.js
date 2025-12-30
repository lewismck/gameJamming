import { PADDLE_WIDTH, PADDLE_HEIGHT } from './Config.js';

export class Paddle {
    constructor(canvas) {
        this.canvas = canvas;
        this.width = PADDLE_WIDTH;
        this.height = PADDLE_HEIGHT;
        this.x = (this.canvas.width - this.width) / 2;
    }

    setWidth(newWidth) {
        this.width = newWidth;
    }

    reset() {
        this.x = (this.canvas.width - this.width) / 2;
    }

    update(input) {
        // Pointer/Touch movement (Absolute)
        if (input.pointerX !== null) {
            this.x = input.pointerX - this.width / 2;
            input.pointerX = null; // Consume the event step? Or just sync? 
            // In original script.js, mouseMove directly sets paddleX.
            // But here we might want to sync.
            // Actually, if we set it every frame based on last pointer position, it sticks.
            // If the user stops moving mouse, pointerX remains valid? 
            // Input.js updates pointerX only on move. 
            // Correct behavior: If pointer moved, update paddle.
        }

        // Keyboard movement (Relative)
        if (input.keys.right && this.x < this.canvas.width - this.width) {
            this.x += 7;
        } else if (input.keys.left && this.x > 0) {
            this.x -= 7;
        }

        // Clamp
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > this.canvas.width) this.x = this.canvas.width - this.width;
    }

    draw(ctx) {
        const y = this.canvas.height - this.height;
        const radius = 10;

        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(this.x, y, this.width, this.height, radius);
        } else {
            // Fallback for browsers not supporting roundRect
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

        // Create gradient for two-tone effect
        const gradient = ctx.createLinearGradient(this.x, y, this.x, y + this.height);
        gradient.addColorStop(0, '#ade0e0ff'); // Top color (Cyan)
        gradient.addColorStop(1, '#007a7a'); // Bottom color (Darker Teal)

        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.restore();
    }

    getY() {
        return this.canvas.height - this.height;
    }
}
