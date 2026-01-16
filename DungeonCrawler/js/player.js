export class Player {
    constructor(startX, startY) {
        this.x = startX;
        this.y = startY;
        this.maxMoves = 3;
        this.movesRemaining = this.maxMoves;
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
}
