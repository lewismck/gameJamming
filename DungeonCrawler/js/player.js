export class Player {
    constructor(startX, startY) {
        this.x = startX;
        this.y = startY;
        this.maxMoves = 3;
        this.movesRemaining = this.maxMoves;
        this.health = 3;
        this.xp = 0;

        this.dungeonsCleared = 0;
        this.maxFireballCharges = 1;
        this.fireballCharges = this.maxFireballCharges;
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
        this.health -= amount;
        if (this.health < 0) this.health = 0;
    }

    isDead() {
        return this.health <= 0;
    }
}
