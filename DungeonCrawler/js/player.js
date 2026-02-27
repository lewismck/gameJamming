import { GameLog } from './gameLog.js';
export class Player {
    constructor(startX, startY, fireballCharges = 1) {
        this.x = startX;
        this.y = startY;
        this.maxMoves = 3;
        this.movesRemaining = this.maxMoves;
        this.health = 3;
        this.xp = 0;

        this.dungeonsCleared = 0;
        this.fireballCharges = fireballCharges;
    }

    resetMoves() {
        this.movesRemaining = this.maxMoves;
    }

    hasMoves() {
        return this.movesRemaining > 0;
    }

    move(dx, dy) {
        if (this.movesRemaining > 0) {
            this.x += dx;
            this.y += dy;
            this.movesRemaining--;
            return true;
        }
        return false;
    }

    takeDamage(amount) {
        GameLog.logMessage("You take " + amount + " damage");
        this.health -= amount;
        if (this.health < 0) this.health = 0;
    }

    isDead() {
        return this.health <= 0;
    }
}
