import { GameObject } from './GameObject.js';
import { gameCanvasHeight } from '../constants.js';

export class Star extends GameObject {
    constructor(x, y, size, speed, color) {
        super(x, y, size, size, color);
        this.speedY = speed;
    }
    update() {
        this.y += this.speedY;
        if (this.y > gameCanvasHeight) {
            this.active = false;
        }
    }
}
