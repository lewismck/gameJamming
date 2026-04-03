import {
    touchControlRadius, touchNubRadius, touchControlAlpha,
    TOUCH_CONTROLS_TEXT, WASD_CONTROLS_TEXT,
    TOUCH_INSTRUCTIONS_TEXT, KEYBOARD_INSTRUCTIONS_TEXT
} from './constants.js';
import {
    touchControlsCanvas, ctxTouch, toggleTouchButton, messageText, instructionsText, resizeCanvas
} from './game.js';

// Input State
export const keys = {};
export let isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
export let showTouchControls = isMobile;
export let movementTouch = { id: null, x: 0, y: 0, active: false, baseX: 0, baseY: 0 };
export let shootingTouch = { id: null, x: 0, y: 0, active: false, baseX: 0, baseY: 0 };

export function getTouchControlPositions() {
    return {
        move: { x: touchControlRadius + 30, y: touchControlsCanvas.height / 2 },
        shoot: { x: touchControlsCanvas.width - touchControlRadius - 30, y: touchControlsCanvas.height / 2 }
    };
}

export function drawTouchControlsOnTheirCanvas() {
    ctxTouch.clearRect(0, 0, touchControlsCanvas.width, touchControlsCanvas.height);
    const positions = getTouchControlPositions();
    ctxTouch.save();
    ctxTouch.globalAlpha = touchControlAlpha;

    // Movement Control
    ctxTouch.beginPath();
    ctxTouch.arc(positions.move.x, positions.move.y, touchControlRadius, 0, Math.PI * 2);
    ctxTouch.fillStyle = 'rgba(100, 100, 100, 0.5)';
    ctxTouch.fill();
    ctxTouch.beginPath();
    ctxTouch.arc(movementTouch.active ? movementTouch.x : positions.move.x,
        movementTouch.active ? movementTouch.y : positions.move.y,
        touchNubRadius, 0, Math.PI * 2);
    ctxTouch.fillStyle = 'rgba(200, 200, 200, 0.7)';
    ctxTouch.fill();

    // Shooting Control
    ctxTouch.beginPath();
    ctxTouch.arc(positions.shoot.x, positions.shoot.y, touchControlRadius, 0, Math.PI * 2);
    ctxTouch.fillStyle = 'rgba(100, 100, 100, 0.5)';
    ctxTouch.fill();
    ctxTouch.beginPath();
    ctxTouch.arc(shootingTouch.active ? shootingTouch.x : positions.shoot.x,
        shootingTouch.active ? shootingTouch.y : positions.shoot.y,
        touchNubRadius, 0, Math.PI * 2);
    ctxTouch.fillStyle = 'rgba(200, 200, 200, 0.7)';
    ctxTouch.fill();

    ctxTouch.restore();
}

export function handleTouchStart(event) {
    event.preventDefault();
    const positions = getTouchControlPositions();
    for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i];
        const rect = touchControlsCanvas.getBoundingClientRect();
        const touchX = touch.clientX - rect.left;
        const touchY = touch.clientY - rect.top;

        let dxMove = touchX - positions.move.x;
        let dyMove = touchY - positions.move.y;
        if (Math.sqrt(dxMove * dxMove + dyMove * dyMove) <= touchControlRadius + 20 && movementTouch.id === null) {
            movementTouch.id = touch.identifier;
            movementTouch.active = true;
            movementTouch.baseX = positions.move.x;
            movementTouch.baseY = positions.move.y;
            movementTouch.x = touchX;
            movementTouch.y = touchY;
        }

        let dxShoot = touchX - positions.shoot.x;
        let dyShoot = touchY - positions.shoot.y;
        if (Math.sqrt(dxShoot * dxShoot + dyShoot * dyShoot) <= touchControlRadius + 20 && shootingTouch.id === null) {
            shootingTouch.id = touch.identifier;
            shootingTouch.active = true;
            shootingTouch.baseX = positions.shoot.x;
            shootingTouch.baseY = positions.shoot.y;
            shootingTouch.x = touchX;
            shootingTouch.y = touchY;
        }
    }
}

export function handleTouchMove(event) {
    event.preventDefault();
    for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i];
        const rect = touchControlsCanvas.getBoundingClientRect();
        const touchX = touch.clientX - rect.left;
        const touchY = touch.clientY - rect.top;

        if (touch.identifier === movementTouch.id) {
            let dx = touchX - movementTouch.baseX;
            let dy = touchY - movementTouch.baseY;
            let dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > touchControlRadius - touchNubRadius) {
                dx = (dx / dist) * (touchControlRadius - touchNubRadius);
                dy = (dy / dist) * (touchControlRadius - touchNubRadius);
            }
            movementTouch.x = movementTouch.baseX + dx;
            movementTouch.y = movementTouch.baseY + dy;
        }

        if (touch.identifier === shootingTouch.id) {
            let dx = touchX - shootingTouch.baseX;
            let dy = touchY - shootingTouch.baseY;
            let dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > touchControlRadius - touchNubRadius) {
                dx = (dx / dist) * (touchControlRadius - touchNubRadius);
                dy = (dy / dist) * (touchControlRadius - touchNubRadius);
            }
            shootingTouch.x = shootingTouch.baseX + dx;
            shootingTouch.y = shootingTouch.baseY + dy;
        }
    }
}

export function handleTouchEnd(event) {
    event.preventDefault();
    for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i];
        if (touch.identifier === movementTouch.id) {
            movementTouch.id = null;
            movementTouch.active = false;
        }
        if (touch.identifier === shootingTouch.id) {
            shootingTouch.id = null;
            shootingTouch.active = false;
        }
    }
    keys['w'] = keys['W'] = false;
    keys['s'] = keys['S'] = false;
    keys['a'] = keys['A'] = false;
    keys['d'] = keys['D'] = false;
    keys['ArrowUp'] = false;
    keys['ArrowDown'] = false;
    keys['ArrowLeft'] = false;
    keys['ArrowRight'] = false;
}

export function processTouchInput() {
    if (!showTouchControls) return;

    keys['w'] = keys['W'] = false;
    keys['s'] = keys['S'] = false;
    keys['a'] = keys['A'] = false;
    keys['d'] = keys['D'] = false;
    keys['ArrowUp'] = false;
    keys['ArrowDown'] = false;
    keys['ArrowLeft'] = false;
    keys['ArrowRight'] = false;

    if (movementTouch.active) {
        const dx = movementTouch.x - movementTouch.baseX;
        const dy = movementTouch.y - movementTouch.baseY;
        const deadZone = 10;

        if (dy < -deadZone) keys['w'] = keys['W'] = true;
        if (dy > deadZone) keys['s'] = keys['S'] = true;
        if (dx < -deadZone) keys['a'] = keys['A'] = true;
        if (dx > deadZone) keys['d'] = keys['D'] = true;
    }

    if (shootingTouch.active) {
        const dx = shootingTouch.x - shootingTouch.baseX;
        const dy = shootingTouch.y - shootingTouch.baseY;
        const deadZone = 10;

        if (dy < -deadZone) keys['ArrowUp'] = true;
        if (dy > deadZone) keys['ArrowDown'] = true;
        if (dx < -deadZone) keys['ArrowLeft'] = true;
        if (dx > deadZone) keys['ArrowRight'] = true;
    }
}

export function updateToggleTouchButtonText() {
    toggleTouchButton.textContent = showTouchControls ? "Hide Touch Controls" : "Show Touch Controls";
    touchControlsCanvas.style.display = showTouchControls ? 'block' : 'none';
    messageText.innerHTML = showTouchControls
        ? TOUCH_CONTROLS_TEXT
        : WASD_CONTROLS_TEXT;
    instructionsText.innerHTML = showTouchControls
        ? TOUCH_INSTRUCTIONS_TEXT
        : KEYBOARD_INSTRUCTIONS_TEXT;
    resizeCanvas();
}

// Event Listeners
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Touch listeners are added in game.js after DOM init or here if we wait for load?
// I'll add them here but wrap in a function or check if element exists.
// Since game.js runs first and creates variables, but DOM might not be ready if script is in head.
// But script will be at end of body. So DOM is ready.
// And game.js runs before input.js, so `touchControlsCanvas` is defined.

export function initTouchControls() {
    if (touchControlsCanvas) {
        touchControlsCanvas.addEventListener('touchstart', handleTouchStart, { passive: false });
        touchControlsCanvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        touchControlsCanvas.addEventListener('touchend', handleTouchEnd, { passive: false });
        touchControlsCanvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });
    }
}
