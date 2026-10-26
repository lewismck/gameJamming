import { GameObject } from './GameObject.js';
import { gameCanvasHeight, playfieldScale } from '../constants.js';

export class PowerUp extends GameObject {
    constructor(x, y, type = 'curtainShot') {
        const size = 20;
        super(x - size / 2, y - size / 2, size, size, 'white');
        this.type = type;
        this.animationTimer = 0;
        this.rainbowColors = ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3'];
        this.healthColor = '#4ADE80';
        this.shieldColor = '#60A5FA';
        this.beamColor = '#06b6d4'; // Cyan
        this.speedY = 1;
        this.pulseScale = 1;
    }

    update() {
        this.y += this.speedY * (playfieldScale ? playfieldScale.speedY : 1);
        this.animationTimer++;
        this.pulseScale = 1 + Math.sin(this.animationTimer * 0.1) * 0.2; // Pulse effect

        if (this.type === 'curtainShot') {
            this.color = this.rainbowColors[Math.floor((this.animationTimer / 10) % this.rainbowColors.length)];
        } else if (this.type === 'healthBoost') {
            this.color = this.healthColor;
        } else if (this.type === 'shield') {
            this.color = this.shieldColor;
        } else if (this.type === 'beamWeapon') {
            this.color = this.beamColor;
        }

        if (this.y > gameCanvasHeight + this.height) {
            this.active = false;
        }
    }

    draw(context) {
        if (!this.active) return;
        context.save();
        context.translate(this.x + this.width / 2, this.y + this.height / 2);
        context.scale(this.pulseScale, this.pulseScale);

        // Glow Effect
        context.shadowBlur = 15;
        context.shadowColor = this.color;

        if (this.type === 'curtainShot') {
            // Rainbow Star/Diamond
            context.fillStyle = this.color;
            context.beginPath();
            context.moveTo(0, -this.height / 2);
            context.lineTo(this.width / 4, -this.height / 4);
            context.lineTo(this.width / 2, 0);
            context.lineTo(this.width / 4, this.height / 4);
            context.lineTo(0, this.height / 2);
            context.lineTo(-this.width / 4, this.height / 4);
            context.lineTo(-this.width / 2, 0);
            context.lineTo(-this.width / 4, -this.height / 4);
            context.closePath();
            context.fill();
        } else if (this.type === 'healthBoost') {
            // Glowing Cross/Heart
            context.fillStyle = this.color;
            const barWidth = this.width / 3;
            context.fillRect(-barWidth / 2, -this.height / 2, barWidth, this.height);
            context.fillRect(-this.width / 2, -barWidth / 2, this.width, barWidth);
        } else if (this.type === 'shield') {
            // Glowing Shield Orb
            context.strokeStyle = this.color;
            context.lineWidth = 3;
            context.beginPath();
            context.arc(0, 0, this.width / 2, 0, Math.PI * 2);
            context.stroke();
            context.fillStyle = this.color;
            context.globalAlpha = 0.3;
            context.fill();
        } else if (this.type === 'beamWeapon') {
            // Glowing Cylinder / Beam icon
            context.fillStyle = this.color;
            context.fillRect(-this.width / 4, -this.height / 2, this.width / 2, this.height);
            context.beginPath();
            context.arc(0, -this.height / 2, this.width / 4, 0, Math.PI * 2);
            context.arc(0, this.height / 2, this.width / 4, 0, Math.PI * 2);
            context.fill();
        }

        context.restore();
    }
}
