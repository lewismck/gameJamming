import { showStartScreen, resizeCanvas, drawInstructionIcons, registerDefaultGalleryItems, gameCanvas, ctxGame } from './game.js';
import { debugFlags, startGallery } from './debug.js';

window.addEventListener('load', () => {
    registerDefaultGalleryItems();
    showStartScreen();
    resizeCanvas();
    drawInstructionIcons();
    if (debugFlags.gallery) {
        startGallery(gameCanvas, ctxGame);
    }
});
