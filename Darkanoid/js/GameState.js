import { EventEmitter } from './EventEmitter.js';

export class GameState extends EventEmitter {
    constructor() {
        super();
        this.reset();
        this.difficulty = 'normal';
    }

    reset() {
        this.score = 0;
        this.lives = 3;
        this.combo = 0;
        this.level = 1;
        this.gameState = 'MENU'; // MENU, PLAYING, GAMEOVER
        this.emit('stateUpdated', this);
    }

    setDifficulty(diff) {
        this.difficulty = diff;
        this.emit('difficultyChanged', this.difficulty);
        this.emit('stateUpdated', this);
    }

    setGameState(state) {
        this.gameState = state;
        this.emit('gameStateChanged', this.gameState);
        this.emit('stateUpdated', this);
    }

    addScore(points) {
        this.score += points;
        this.emit('stateUpdated', this);
    }

    incrementCombo() {
        this.combo++;
        this.emit('stateUpdated', this);
    }

    resetCombo() {
        this.combo = 0;
        this.emit('stateUpdated', this);
    }

    addLife() {
        this.lives++;
        this.emit('stateUpdated', this);
    }

    loseLife() {
        this.lives--;
        this.emit('lifeLost', this.lives);
        this.emit('stateUpdated', this);
        if (this.lives <= 0) {
            this.setGameState('GAMEOVER');
        }
    }

    levelUp() {
        this.level++;
        this.emit('levelUp', this.level);
        this.emit('stateUpdated', this);
    }

    // Handles logic from hits
    handleBrickHit(scoreIncrement) {
        for (let i = 0; i < scoreIncrement; i++) {
            this.incrementCombo();
            this.addScore(this.combo);
        }
    }
}
