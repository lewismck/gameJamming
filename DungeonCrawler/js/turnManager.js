import { GameLog } from './gameLog.js';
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
        if (this.currentTurn !== 'player') {
            GameLog.logMessage("It is now the " + this.currentTurn + "'s turn");
        }
        return this.currentTurn;
    }
}
