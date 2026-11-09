import { Game } from './Game.js';

window.addEventListener('load', () => {
    const game = new Game();

    const container = document.getElementById('screen') || document.getElementById('game-container');
    if (container && typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => game.resize());
        ro.observe(container);
    }

    window.addEventListener('resize', () => {
        game.resize();
    });

    // Initial resize to ensure correct sizing
    game.resize();
});
