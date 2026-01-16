export class TurnManager {
    constructor() {
        this.turnClasses = ['player', 'environment', 'enemy'];
        this.currentTurnIndex = 0;
    }

    get currentTurn() {
        return this.turnClasses[this.currentTurnIndex];
    }

    nextTurn() {
        this.currentTurnIndex = (this.currentTurnIndex + 1) % this.turnClasses.length;
        // console.log(`Turn changed to: ${this.currentTurn}`);
        return this.currentTurn;
    }
}
