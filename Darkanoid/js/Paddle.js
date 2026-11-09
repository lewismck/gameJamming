import { PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_BOTTOM_GAP } from './Config.js';
import { PALETTE } from './render/palette.js';

export class Paddle {
    constructor(canvas, bottomGap = PADDLE_BOTTOM_GAP) {
        this.canvas = canvas;
        this.width = PADDLE_WIDTH;
        this.height = PADDLE_HEIGHT;
        this.bottomGap = bottomGap;
        this.x = (this.canvas.width - this.width) / 2;
        this.dx = 0;

        // Visual personality state (does not affect hitbox)
        this.hitSquash = 0;
        this.winceTicks = 0;
        this.blinkCooldown = 140;
        this.blinkTicks = 0;
        this.lookX = 0;
        this.lookY = -1;
        this.combo = 0;
        this.isHardcore = false;
    }

    setWidth(newWidth) {
        this.width = newWidth;
        this.isHardcore = newWidth < PADDLE_WIDTH * 0.85;
    }

    reset() {
        this.x = (this.canvas.width - this.width) / 2;
        this.dx = 0;
        this.hitSquash = 0;
    }

    triggerHit() {
        this.hitSquash = 1.0;
    }

    triggerWince() {
        this.winceTicks = 75;
    }

    updatePersonality(balls, combo = 0) {
        this.combo = combo;

        if (this.hitSquash > 0) {
            this.hitSquash = Math.max(0, this.hitSquash - 0.12);
        }
        if (this.winceTicks > 0) {
            this.winceTicks--;
        }

        this.blinkCooldown--;
        if (this.blinkCooldown <= 0) {
            this.blinkTicks = 6;
            this.blinkCooldown = 130 + Math.floor(Math.random() * 110);
        }
        if (this.blinkTicks > 0) {
            this.blinkTicks--;
        }

        if (balls && balls.length > 0) {
            let nearest = balls[0];
            let bestDist = Infinity;
            const centerX = this.x + this.width / 2;
            const centerY = this.getY();

            for (const b of balls) {
                const d = Math.hypot(b.x - centerX, b.y - centerY);
                if (d < bestDist) {
                    bestDist = d;
                    nearest = b;
                }
            }

            const vx = nearest.x - centerX;
            const vy = nearest.y - centerY;
            const len = Math.hypot(vx, vy) || 1;
            this.lookX = Math.max(-1, Math.min(1, (vx / len) * 1.4));
            this.lookY = Math.max(-1, Math.min(1, (vy / len) * 1.4));
        }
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
        if (!ctx) return;
        const baseY = this.getY();
        const visualH = this.height + 4; // Visual chassis thickness (14px), top stays aligned with getY()
        const squashX = 1 + this.hitSquash * 0.08;
        const squashY = 1 - this.hitSquash * 0.22;

        const w = this.width * squashX;
        const h = visualH * squashY;
        const x = this.x - (w - this.width) / 2;
        const y = baseY + (visualH - h) * 0.5;

        const emitterColor = this.isHardcore ? PALETTE.magenta : PALETTE.cyan;
        const capW = Math.min(12, Math.max(8, Math.round(w * 0.12)));

        ctx.save();

        // Ambient under-glow beneath the VAUS capsule
        ctx.fillStyle = this.isHardcore
            ? 'rgba(255, 46, 136, 0.28)'
            : 'rgba(0, 229, 255, 0.26)';
        ctx.fillRect(x - 2, y - 1, w + 4, h + 3);

        // Main dark metallic chassis
        ctx.fillStyle = PALETTE.metalDark;
        ctx.fillRect(x + 2, y, w - 4, h);

        // Top metallic bevel highlight
        ctx.fillStyle = PALETTE.metalLight;
        ctx.fillRect(x + capW, y, w - capW * 2, 2);

        // Mid metallic body plate
        ctx.fillStyle = PALETTE.metalMid;
        ctx.fillRect(x + capW, y + 2, w - capW * 2, h - 4);

        // Hardcore mode amber/black hazard stripes on shoulders
        if (this.isHardcore) {
            ctx.fillStyle = PALETTE.amber;
            for (let sx = x + capW + 2; sx < x + w - capW - 4; sx += 8) {
                ctx.fillRect(sx, y + h - 3, 4, 2);
            }
        } else {
            // Neon top energy rail
            ctx.fillStyle = emitterColor;
            ctx.fillRect(x + capW + 2, y + 1, w - (capW + 2) * 2, 1.5);
        }

        // Left & right glowing emitter thruster caps
        ctx.fillStyle = emitterColor;
        ctx.fillRect(x, y + 1, capW - 1, h - 2);
        ctx.fillRect(x + w - capW + 1, y + 1, capW - 1, h - 2);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 2, y + 2, capW - 4, 2);
        ctx.fillRect(x + w - capW + 2, y + 2, capW - 4, 2);

        // Center dark visor window for LED eyes
        const visorW = Math.min(28, Math.max(20, w * 0.32));
        const visorX = x + (w - visorW) / 2;
        const visorY = y + 3;
        const visorH = Math.max(6, h - 5);

        ctx.fillStyle = '#07060c';
        ctx.fillRect(visorX, visorY, visorW, visorH);

        // Reactive pixel LED eyes inside visor
        const eyeColor = this.winceTicks > 0
            ? PALETTE.danger
            : (this.combo >= 10 ? PALETTE.amber : PALETTE.phosphor);
        ctx.fillStyle = eyeColor;

        const leftEyeX = Math.round(visorX + visorW * 0.3 + this.lookX * 2);
        const rightEyeX = Math.round(visorX + visorW * 0.7 - 2 + this.lookX * 2);
        const eyeY = Math.round(visorY + visorH * 0.5 - 2 + this.lookY * 1);

        if (this.winceTicks > 0) {
            // Squinting '> <' eyes on life lost
            ctx.fillRect(leftEyeX - 1, eyeY, 3, 1);
            ctx.fillRect(leftEyeX, eyeY + 1, 2, 1);
            ctx.fillRect(rightEyeX, eyeY, 3, 1);
            ctx.fillRect(rightEyeX, eyeY + 1, 2, 1);
        } else if (this.blinkTicks > 0) {
            // Blinking '- -' horizontal slits
            ctx.fillRect(leftEyeX - 1, eyeY + 1, 3, 1);
            ctx.fillRect(rightEyeX - 1, eyeY + 1, 3, 1);
        } else if (this.combo >= 10) {
            // Excited '^ ^' combo eyes
            ctx.fillRect(leftEyeX, eyeY, 2, 1);
            ctx.fillRect(leftEyeX - 1, eyeY + 1, 1, 1);
            ctx.fillRect(leftEyeX + 2, eyeY + 1, 1, 1);

            ctx.fillRect(rightEyeX, eyeY, 2, 1);
            ctx.fillRect(rightEyeX - 1, eyeY + 1, 1, 1);
            ctx.fillRect(rightEyeX + 2, eyeY + 1, 1, 1);
        } else {
            // Alert 2x3 pixel LED eyes tracking the ball
            ctx.fillRect(leftEyeX, eyeY, 2, 3);
            ctx.fillRect(rightEyeX, eyeY, 2, 3);
        }

        ctx.restore();
    }

    getY() {
        return this.canvas.height - this.bottomGap - this.height;
    }
}
