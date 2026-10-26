import { GameObject } from './GameObject.js';
import { gameCanvasHeight, playfieldScale } from '../constants.js';
import { drawPowerUpCapsule } from '../render/enemyArt.js';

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
        drawPowerUpCapsule(context, this);
    }
}
