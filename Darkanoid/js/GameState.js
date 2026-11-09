import { EventEmitter } from './EventEmitter.js';

export class GameState extends EventEmitter {
    constructor() {
        super();
        this.difficulty = 'normal';
        this.reset();
    }

    reset() {
        this.score = 0;
        this.lives = 3;
        this.combo = 0;
        this.bestCombo = 0;
        this.level = 1;
        this.gameState = 'ATTRACT'; // ATTRACT, SELECT, PLAYING, PAUSED, GAMEOVER, INITIALS, HISCORES
        this.emit('stateUpdated', this);
    }

    setDifficulty(diff) {
        this.difficulty = diff;
        this.emit('difficultyChanged', this.difficulty);
        this.emit('stateUpdated', this);
    }

    setGameState(state) {
        const normalized = state === 'MENU' ? 'ATTRACT' : state;
        this.gameState = normalized;
        this.emit('gameStateChanged', this.gameState);
        this.emit('stateUpdated', this);
    }

    addScore(points) {
        this.score += points;
        this.emit('stateUpdated', this);
    }

    incrementCombo() {
        this.combo++;
        if (this.combo > this.bestCombo) {
            this.bestCombo = this.combo;
        }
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

    handleBrickHit(scoreIncrement) {
        for (let i = 0; i < scoreIncrement; i++) {
            this.incrementCombo();
            this.addScore(this.combo);
        }
    }
}
