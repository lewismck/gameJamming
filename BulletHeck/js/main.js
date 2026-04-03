import { showStartScreen, resizeCanvas, drawInstructionIcons } from './game.js';

window.addEventListener('load', () => {
    showStartScreen();
    resizeCanvas();
    drawInstructionIcons();
});