import {
    gameCanvasWidth, touchControlsHeight,
    touchControlRadius, touchNubRadius, touchControlAlpha,
    TOUCH_CONTROLS_TEXT, WASD_CONTROLS_TEXT
} from './constants.js';
import {
    touchControlsCanvas, ctxTouch, toggleTouchButton, messageText, instructionsText, resizeCanvas,
    gameRunning, gameOver, messageTitle
} from './game.js';
import { PALETTE } from './render/palette.js';
import { renderInstructionsControls } from './ui/menus.js';
import { renderTitleScreenOverlay } from './ui/titleScreen.js';
import { statsManager } from './stats.js';

// Input State
export const keys = {};
export let isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
export let showTouchControls = isMobile;
export function toggleShowTouchControls() {
    showTouchControls = !showTouchControls;
}
export let movementTouch = { id: null, x: 0, y: 0, active: false, baseX: 0, baseY: 0 };
export let shootingTouch = { id: null, x: 0, y: 0, active: false, baseX: 0, baseY: 0 };

export function getTouchControlPositions() {
    const logicalWidth = gameCanvasWidth || touchControlsCanvas.width;
    const logicalHeight = touchControlsHeight || touchControlsCanvas.height;
    return {
        move: { x: touchControlRadius + 30, y: logicalHeight / 2 },
        shoot: { x: logicalWidth - touchControlRadius - 30, y: logicalHeight / 2 }
    };
}

function drawDeckScrew(ctx, x, y) {
    ctx.fillStyle = '#070312';
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 1);
    ctx.lineTo(x + 2, y + 1);
    ctx.stroke();
}

export function drawTouchControlsOnTheirCanvas() {
    const logicalWidth = gameCanvasWidth || touchControlsCanvas.width;
    const logicalHeight = touchControlsHeight || touchControlsCanvas.height;
    ctxTouch.clearRect(0, 0, logicalWidth, logicalHeight);
    const positions = getTouchControlPositions();
    ctxTouch.save();

    // 1. Arcade Control Deck Panel Surface
    const deckGrad = ctxTouch.createLinearGradient(0, 0, 0, logicalHeight);
    deckGrad.addColorStop(0, '#1B1035');
    deckGrad.addColorStop(0.5, '#110824');
    deckGrad.addColorStop(1, '#080414');
    ctxTouch.fillStyle = deckGrad;
    ctxTouch.fillRect(0, 0, logicalWidth, logicalHeight);

    // Top neon cyan bevel strip + diagonal hazard accents
    ctxTouch.fillStyle = PALETTE.electricCyan;
    ctxTouch.fillRect(0, 0, logicalWidth, 2);
    ctxTouch.fillStyle = 'rgba(255, 42, 138, 0.35)';
    ctxTouch.fillRect(0, 2, logicalWidth, 2);

    // Corner hex screws
    drawDeckScrew(ctxTouch, 12, 12);
    drawDeckScrew(ctxTouch, logicalWidth - 12, 12);
    drawDeckScrew(ctxTouch, 12, logicalHeight - 12);
    drawDeckScrew(ctxTouch, logicalWidth - 12, logicalHeight - 12);

    // Center "1P" silkscreen plate
    const centerX = logicalWidth / 2;
    const centerY = logicalHeight / 2;
    ctxTouch.fillStyle = 'rgba(7, 3, 18, 0.75)';
    ctxTouch.strokeStyle = 'rgba(34, 240, 255, 0.35)';
    ctxTouch.lineWidth = 1.5;
    ctxTouch.beginPath();
    ctxTouch.rect(centerX - 34, 10, 68, 20);
    ctxTouch.fill();
    ctxTouch.stroke();
    ctxTouch.fillStyle = PALETTE.solarGold;
    ctxTouch.font = '9px "Press Start 2P", monospace';
    ctxTouch.textAlign = 'center';
    ctxTouch.textBaseline = 'middle';
    ctxTouch.fillText('1P DECK', centerX, 20);

    ctxTouch.globalAlpha = Math.max(0.82, touchControlAlpha);

    // 2. Left Control: Ball-Top Arcade Joystick (MOVE)
    const moveBaseX = positions.move.x;
    const moveBaseY = positions.move.y;
    const moveNubX = movementTouch.active ? movementTouch.x : moveBaseX;
    const moveNubY = movementTouch.active ? movementTouch.y : moveBaseY;
    const moveDx = moveNubX - moveBaseX;
    const moveDy = moveNubY - moveBaseY;

    // Recessed gate well
    ctxTouch.fillStyle = '#070312';
    ctxTouch.beginPath();
    ctxTouch.arc(moveBaseX, moveBaseY, touchControlRadius, 0, Math.PI * 2);
    ctxTouch.fill();
    ctxTouch.strokeStyle = movementTouch.active ? PALETTE.neonMint : PALETTE.ultraviolet;
    ctxTouch.lineWidth = 3;
    ctxTouch.stroke();

    // Inner dust washer ring
    ctxTouch.fillStyle = '#140B29';
    ctxTouch.beginPath();
    ctxTouch.arc(moveBaseX, moveBaseY, touchControlRadius * 0.52, 0, Math.PI * 2);
    ctxTouch.fill();
    ctxTouch.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctxTouch.lineWidth = 1.5;
    ctxTouch.stroke();

    // 4 cardinal gate chevrons
    const cardinals = [
        { angle: -Math.PI / 2, active: moveDy < -10 },
        { angle: Math.PI / 2, active: moveDy > 10 },
        { angle: Math.PI, active: moveDx < -10 },
        { angle: 0, active: moveDx > 10 },
    ];
    cardinals.forEach(dir => {
        const r = touchControlRadius - 9;
        const cx = moveBaseX + Math.cos(dir.angle) * r;
        const cy = moveBaseY + Math.sin(dir.angle) * r;
        ctxTouch.fillStyle = dir.active ? PALETTE.neonMint : 'rgba(244, 198, 255, 0.35)';
        ctxTouch.beginPath();
        ctxTouch.arc(cx, cy, dir.active ? 4 : 2.5, 0, Math.PI * 2);
        ctxTouch.fill();
    });

    // Tilting chrome joystick shaft
    ctxTouch.lineCap = 'round';
    ctxTouch.strokeStyle = '#070312';
    ctxTouch.lineWidth = 11;
    ctxTouch.beginPath();
    ctxTouch.moveTo(moveBaseX, moveBaseY);
    ctxTouch.lineTo(moveNubX, moveNubY);
    ctxTouch.stroke();

    ctxTouch.strokeStyle = '#CBD5E1';
    ctxTouch.lineWidth = 6;
    ctxTouch.beginPath();
    ctxTouch.moveTo(moveBaseX, moveBaseY);
    ctxTouch.lineTo(moveNubX, moveNubY);
    ctxTouch.stroke();

    // Glossy 3D ball-top
    ctxTouch.fillStyle = '#070312';
    ctxTouch.beginPath();
    ctxTouch.arc(moveNubX, moveNubY + 2, touchNubRadius + 2, 0, Math.PI * 2);
    ctxTouch.fill();

    ctxTouch.fillStyle = PALETTE.hotPink;
    ctxTouch.beginPath();
    ctxTouch.arc(moveNubX, moveNubY, touchNubRadius, 0, Math.PI * 2);
    ctxTouch.fill();

    // Bottom hemisphere shading
    ctxTouch.fillStyle = 'rgba(131, 24, 67, 0.55)';
    ctxTouch.beginPath();
    ctxTouch.arc(moveNubX, moveNubY, touchNubRadius - 2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctxTouch.fill();

    // Top-left specular highlight
    ctxTouch.fillStyle = PALETTE.starWhite;
    ctxTouch.beginPath();
    ctxTouch.arc(moveNubX - touchNubRadius * 0.32, moveNubY - touchNubRadius * 0.32, touchNubRadius * 0.26, 0, Math.PI * 2);
    ctxTouch.fill();

    ctxTouch.fillStyle = 'rgba(255, 247, 255, 0.7)';
    ctxTouch.font = '8px "Press Start 2P", monospace';
    ctxTouch.fillText('MOVE', moveBaseX, moveBaseY + touchControlRadius + 10);

    // 3. Right Control: Neon Fire Ring (FIRE)
    const shootBaseX = positions.shoot.x;
    const shootBaseY = positions.shoot.y;
    const shootNubX = shootingTouch.active ? shootingTouch.x : shootBaseX;
    const shootNubY = shootingTouch.active ? shootingTouch.y : shootBaseY;
    const shootDx = shootNubX - shootBaseX;
    const shootDy = shootNubY - shootBaseY;
    const shootDist = Math.hypot(shootDx, shootDy);
    const aimAngle = Math.atan2(shootDy, shootDx);

    // Recessed reticle well
    ctxTouch.fillStyle = '#070312';
    ctxTouch.beginPath();
    ctxTouch.arc(shootBaseX, shootBaseY, touchControlRadius, 0, Math.PI * 2);
    ctxTouch.fill();
    ctxTouch.strokeStyle = shootingTouch.active ? PALETTE.solarGold : PALETTE.electricCyan;
    ctxTouch.lineWidth = 3;
    ctxTouch.stroke();

    // Inner radar ring
    ctxTouch.strokeStyle = 'rgba(34, 240, 255, 0.25)';
    ctxTouch.lineWidth = 1.5;
    ctxTouch.beginPath();
    ctxTouch.arc(shootBaseX, shootBaseY, touchControlRadius * 0.58, 0, Math.PI * 2);
    ctxTouch.stroke();

    // 8 directional aim arrows around the perimeter
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        let angleDiff = Math.abs(Math.atan2(Math.sin(a - aimAngle), Math.cos(a - aimAngle)));
        const isLit = shootingTouch.active && shootDist > 10 && angleDiff < Math.PI / 5;
        const r = touchControlRadius - 9;
        const ax = shootBaseX + Math.cos(a) * r;
        const ay = shootBaseY + Math.sin(a) * r;

        ctxTouch.save();
        ctxTouch.translate(ax, ay);
        ctxTouch.rotate(a);
        ctxTouch.fillStyle = isLit ? PALETTE.solarGold : 'rgba(34, 240, 255, 0.4)';
        ctxTouch.beginPath();
        ctxTouch.moveTo(5, 0);
        ctxTouch.lineTo(-3, -4);
        ctxTouch.lineTo(-3, 4);
        ctxTouch.closePath();
        ctxTouch.fill();
        ctxTouch.restore();
    }

    // Active aim vector laser line
    if (shootingTouch.active && shootDist > 6) {
        ctxTouch.strokeStyle = PALETTE.solarGold;
        ctxTouch.lineWidth = 2.5;
        ctxTouch.beginPath();
        ctxTouch.moveTo(shootBaseX, shootBaseY);
        ctxTouch.lineTo(shootNubX, shootNubY);
        ctxTouch.stroke();
    }

    // Fire target puck
    ctxTouch.fillStyle = '#070312';
    ctxTouch.beginPath();
    ctxTouch.arc(shootNubX, shootNubY, touchNubRadius + 2, 0, Math.PI * 2);
    ctxTouch.fill();

    ctxTouch.fillStyle = shootingTouch.active ? PALETTE.solarGold : PALETTE.electricCyan;
    ctxTouch.beginPath();
    ctxTouch.arc(shootNubX, shootNubY, touchNubRadius - 2, 0, Math.PI * 2);
    ctxTouch.fill();

    // Reticle crosshairs on puck
    ctxTouch.strokeStyle = '#070312';
    ctxTouch.lineWidth = 2;
    ctxTouch.beginPath();
    ctxTouch.moveTo(shootNubX - 8, shootNubY);
    ctxTouch.lineTo(shootNubX + 8, shootNubY);
    ctxTouch.moveTo(shootNubX, shootNubY - 8);
    ctxTouch.lineTo(shootNubX, shootNubY + 8);
    ctxTouch.stroke();

    ctxTouch.fillStyle = 'rgba(255, 247, 255, 0.7)';
    ctxTouch.font = '8px "Press Start 2P", monospace';
    ctxTouch.fillText('FIRE', shootBaseX, shootBaseY + touchControlRadius + 10);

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
    if (!gameRunning && !gameOver) {
        const hiScore = statsManager?.getStats?.()?.allTime?.highestScore || 0;
        renderTitleScreenOverlay(messageTitle, messageText, {
            highScore: hiScore,
            isTouch: showTouchControls,
        });
    } else if (!gameOver) {
        messageText.innerHTML = showTouchControls
            ? TOUCH_CONTROLS_TEXT
            : WASD_CONTROLS_TEXT;
    }
    renderInstructionsControls(instructionsText, showTouchControls);
    resizeCanvas();
}

// Event Listeners
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});


export function initTouchControls(canvasEl = null) {
    const targetCanvas = canvasEl || (typeof document !== 'undefined' ? document.getElementById('touchControlsCanvas') : null);
    if (targetCanvas) {
        targetCanvas.addEventListener('touchstart', handleTouchStart, { passive: false });
        targetCanvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        targetCanvas.addEventListener('touchend', handleTouchEnd, { passive: false });
        targetCanvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });
    }
}
