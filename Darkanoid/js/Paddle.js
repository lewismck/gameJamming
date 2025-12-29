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
        ctx.beginPath();
        ctx.rect(this.x, this.canvas.height - this.height, this.width, this.height);
        ctx.fillStyle = '#00feff'; // Neon blueish
        ctx.fill();
        ctx.closePath();
    }
}
