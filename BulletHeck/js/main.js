import { Game } from './core/Game.js';
import { drawInstructionIcons } from './game.js';

let game;

window.addEventListener('load', () => {
    game = new Game();
    game.showStartScreen();
    game.resizeCanvas();
    // Assuming drawInstructionIcons doesn't depend heavily on game state
    // We may need to pass game instances if it does.
    if (typeof drawInstructionIcons === 'function') {
        drawInstructionIcons();
    }
});

// Since some parts of the system might expect a global `game`, we can attach it to window.
window.game = game;