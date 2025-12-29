import { Game } from './Game.js';

window.addEventListener('load', () => {
    const game = new Game();

    window.addEventListener('resize', () => {
        game.resize();
    });

    // Initial resize to ensure correct sizing
    game.resize();
});
