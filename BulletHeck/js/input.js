import {
    gameCanvasWidth, touchControlsHeight,
    touchControlRadius, touchNubRadius, touchControlAlpha,
    TOUCH_CONTROLS_TEXT, WASD_CONTROLS_TEXT
} from './constants.js';
import {
    touchControlsCanvas, ctxTouch, toggleTouchButton, messageText, instructionsText, resizeCanvas,
    gameRunning, gameOver, messageTitle, useHeckBomb
} from './game.js';
import { PALETTE } from './render/palette.js';
import { renderInstructionsControls } from './ui/menus.js';
import { renderTitleScreenOverlay } from './ui/titleScreen.js';
import { statsManager } from './stats.js';
import { BALANCE } from './balance.js';
import { heckState } from './systems/grazeBomb.js';

// Input State
export const keys = {};
export let isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
export let showTouchControls = isMobile;
if (typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('touch-controls-active', showTouchControls);
}
export function toggleShowTouchControls() {
    showTouchControls = !showTouchControls;
}
export let movementTouch = { id: null, x: 0, y: 0, active: false, baseX: 0, baseY: 0 };
export let shootingTouch = { id: null, x: 0, y: 0, active: false, baseX: 0, baseY: 0 };

// Analog touch state read directly by Player for smooth 360-degree movement and aiming
export const analogMove = { x: 0, y: 0, active: false };
export const analogAim = { angle: -Math.PI / 2, active: false };

export function resetTouchState() {
    movementTouch.id = null;
    movementTouch.active = false;
    shootingTouch.id = null;
    shootingTouch.active = false;
    analogMove.x = 0;
    analogMove.y = 0;
    analogMove.active = false;
    analogAim.active = false;
}

/**
 * Shapes a raw stick displacement (dx, dy) against a physical drag radius:
 * - Applies a circular dead zone (BALANCE.touch.deadZone)
 * - Applies a non-linear response curve (BALANCE.touch.curve) for fine micro-control near center
 * - Guarantees magnitude <= 1 in all directions (including diagonals)
 */
export function shapeStick(dx, dy, radius = (touchControlRadius - touchNubRadius) * BALANCE.touch.dragRadiusMultiplier) {
    const safeRadius = Math.max(1, radius);
    const hyp = Math.hypot(dx, dy);
    if (hyp === 0) return { x: 0, y: 0, magnitude: 0 };
    const mag = Math.min(1, hyp / safeRadius);
    const dz = Math.max(0, Math.min(0.95, BALANCE.touch.deadZone));
    if (mag <= dz) return { x: 0, y: 0, magnitude: 0 };
    const normalized = (mag - dz) / (1 - dz);
    const scaled = Math.min(1, Math.pow(normalized, BALANCE.touch.curve));
    return {
        x: (dx / hyp) * scaled,
        y: (dy / hyp) * scaled,
        magnitude: scaled,
    };
}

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

export function drawDeckBombButton(ctx, cx, cy, state = {}) {
    const bombs = Math.max(0, Math.floor(state.bombs || 0));
    const hasBombs = bombs > 0;
    const maxBombs = BALANCE?.bomb?.maxCharges || 3;
    const meter = Math.max(0, Math.min(100, Math.floor(state.meter || 0)));
    const isFullCapacity = bombs >= maxBombs;
    const isGrazePulsing = (state.grazePulseTimer || 0) > 0;

    // Radial gauge progress towards the next bomb (or 100% full if at max capacity)
    const progress = isFullCapacity ? 1 : Math.max(0, Math.min(1, meter / 100));

    ctx.save();

    // 1. Recessed bezel plate base
    ctx.fillStyle = '#070312';
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.fill();

    // 2. Annular progress track groove
    ctx.strokeStyle = '#18102B';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 24.5, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Radial progress arc (ticks clockwise from 12 o'clock: -PI/2)
    if (progress > 0.005) {
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + progress * (Math.PI * 2);

        let arcColor;
        if (isGrazePulsing || isFullCapacity) {
            arcColor = PALETTE.solarGold;
        } else {
            arcColor = PALETTE.electricCyan;
        }

        ctx.strokeStyle = arcColor;
        ctx.lineWidth = 3.5;
        ctx.lineCap = progress >= 0.98 ? 'butt' : 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, 24.5, startAngle, endAngle);
        ctx.stroke();
    }

    // 4. Tactical 12 o'clock calibration tick marker
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22.5);
    ctx.lineTo(cx, cy - 26.5);
    ctx.stroke();

    // 5. Outer bezel stroke
    ctx.strokeStyle = hasBombs ? (isFullCapacity ? PALETTE.laserYellow : '#3D256B') : '#2D1E52';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.stroke();

    // 6. Graze flash halo ring (expands briefly when a bullet is grazed)
    if (isGrazePulsing) {
        const pulseFrac = Math.min(1, state.grazePulseTimer / 10);
        ctx.strokeStyle = `rgba(255, 228, 94, ${0.7 * pulseFrac})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 27 + (1 - pulseFrac) * 3, 0, Math.PI * 2);
        ctx.stroke();
    }

    // 7. Pushbutton cap (recessed inside annular gauge)
    ctx.fillStyle = hasBombs ? PALETTE.hotPink : '#160F29';
    ctx.beginPath();
    ctx.arc(cx, cy, 20.5, 0, Math.PI * 2);
    ctx.fill();

    // Inner bevel rim
    ctx.strokeStyle = hasBombs ? PALETTE.solarGold : 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();

    // 8. Pushbutton label text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (hasBombs) {
        ctx.fillStyle = PALETTE.starWhite;
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.fillText('BOMB', cx, cy - 4);
        ctx.fillStyle = PALETTE.laserYellow;
        ctx.font = '7px "Press Start 2P", monospace';
        ctx.fillText(`x${bombs}`, cx, cy + 7);
    } else {
        ctx.fillStyle = '#94A3B8';
        ctx.font = '7px "Press Start 2P", monospace';
        ctx.fillText('HECK', cx, cy - 4);
        ctx.fillStyle = isGrazePulsing ? PALETTE.solarGold : PALETTE.electricCyan;
        ctx.font = '6px "Press Start 2P", monospace';
        ctx.fillText(`${meter}%`, cx, cy + 6);
    }
    ctx.restore();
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

    // Center BOMB pushbutton
    const centerX = logicalWidth / 2;
    const centerY = logicalHeight / 2;
    drawDeckBombButton(ctxTouch, centerX, centerY, heckState);

    ctxTouch.globalAlpha = Math.max(0.82, touchControlAlpha);

    // 2. Left Control: Ball-Top Arcade Joystick (MOVE)
    const moveBaseX = (movementTouch.active && movementTouch.baseX > 0) ? movementTouch.baseX : positions.move.x;
    const moveBaseY = (movementTouch.active && movementTouch.baseY > 0) ? movementTouch.baseY : positions.move.y;
    const rawMoveDx = movementTouch.active ? (movementTouch.x - moveBaseX) : 0;
    const rawMoveDy = movementTouch.active ? (movementTouch.y - moveBaseY) : 0;
    const rawMoveDist = Math.hypot(rawMoveDx, rawMoveDy);
    const visualMaxTravel = touchControlRadius - touchNubRadius;
    const visualMoveScale = rawMoveDist > visualMaxTravel ? (visualMaxTravel / rawMoveDist) : 1;
    const moveDx = rawMoveDx * visualMoveScale;
    const moveDy = rawMoveDy * visualMoveScale;
    const moveNubX = moveBaseX + moveDx;
    const moveNubY = moveBaseY + moveDy;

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
    const shootBaseX = (shootingTouch.active && shootingTouch.baseX > 0) ? shootingTouch.baseX : positions.shoot.x;
    const shootBaseY = (shootingTouch.active && shootingTouch.baseY > 0) ? shootingTouch.baseY : positions.shoot.y;
    const rawShootDx = shootingTouch.active ? (shootingTouch.x - shootBaseX) : 0;
    const rawShootDy = shootingTouch.active ? (shootingTouch.y - shootBaseY) : 0;
    const rawShootDist = Math.hypot(rawShootDx, rawShootDy);
    const visualShootScale = rawShootDist > visualMaxTravel ? (visualMaxTravel / rawShootDist) : 1;
    const shootDx = rawShootDx * visualShootScale;
    const shootDy = rawShootDy * visualShootScale;
    const shootNubX = shootBaseX + shootDx;
    const shootNubY = shootBaseY + shootDy;
    const shootDist = Math.hypot(shootDx, shootDy);
    const aimAngle = Math.atan2(rawShootDy, rawShootDx);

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
    const logicalWidth = gameCanvasWidth || touchControlsCanvas.width || 400;
    const logicalHeight = touchControlsHeight || touchControlsCanvas.height || 150;
    const halfWidth = logicalWidth / 2;
    const clampMargin = touchControlRadius + 8;

    for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i];
        const rect = touchControlsCanvas.getBoundingClientRect();
        const touchX = touch.clientX - rect.left;
        const touchY = touch.clientY - rect.top;

        // Check center BOMB pushbutton tap
        const centerX = logicalWidth / 2;
        const centerY = logicalHeight / 2;
        if (Math.hypot(touchX - centerX, touchY - centerY) <= 30) {
            useHeckBomb();
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
                try { navigator.vibrate(40); } catch (_) {}
            }
            continue;
        }

        const dxMove = touchX - positions.move.x;
        const dyMove = touchY - positions.move.y;
        const inLeftHalf = BALANCE.touch.floatingOrigin && touchX < halfWidth;
        if ((inLeftHalf || Math.hypot(dxMove, dyMove) <= touchControlRadius + 20) && movementTouch.id === null) {
            movementTouch.id = touch.identifier;
            movementTouch.active = true;
            if (BALANCE.touch.floatingOrigin) {
                movementTouch.baseX = Math.max(clampMargin, Math.min(halfWidth - clampMargin / 2, touchX));
                movementTouch.baseY = Math.max(clampMargin / 2, Math.min(logicalHeight - clampMargin / 2, touchY));
            } else {
                movementTouch.baseX = positions.move.x;
                movementTouch.baseY = positions.move.y;
            }
            movementTouch.x = touchX;
            movementTouch.y = touchY;
            continue;
        }

        const dxShoot = touchX - positions.shoot.x;
        const dyShoot = touchY - positions.shoot.y;
        const inRightHalf = BALANCE.touch.floatingOrigin && touchX >= halfWidth;
        if ((inRightHalf || Math.hypot(dxShoot, dyShoot) <= touchControlRadius + 20) && shootingTouch.id === null) {
            shootingTouch.id = touch.identifier;
            shootingTouch.active = true;
            if (BALANCE.touch.floatingOrigin) {
                shootingTouch.baseX = Math.max(halfWidth + clampMargin / 2, Math.min(logicalWidth - clampMargin, touchX));
                shootingTouch.baseY = Math.max(clampMargin / 2, Math.min(logicalHeight - clampMargin / 2, touchY));
            } else {
                shootingTouch.baseX = positions.shoot.x;
                shootingTouch.baseY = positions.shoot.y;
            }
            shootingTouch.x = touchX;
            shootingTouch.y = touchY;
        }
    }
    processTouchInput();
}

export function handleTouchMove(event) {
    event.preventDefault();
    const maxDrag = (touchControlRadius - touchNubRadius) * BALANCE.touch.dragRadiusMultiplier;
    for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i];
        const rect = touchControlsCanvas.getBoundingClientRect();
        const touchX = touch.clientX - rect.left;
        const touchY = touch.clientY - rect.top;

        if (touch.identifier === movementTouch.id) {
            let dx = touchX - movementTouch.baseX;
            let dy = touchY - movementTouch.baseY;
            let dist = Math.hypot(dx, dy);

            if (dist > maxDrag) {
                dx = (dx / dist) * maxDrag;
                dy = (dy / dist) * maxDrag;
            }
            movementTouch.x = movementTouch.baseX + dx;
            movementTouch.y = movementTouch.baseY + dy;
        }

        if (touch.identifier === shootingTouch.id) {
            let dx = touchX - shootingTouch.baseX;
            let dy = touchY - shootingTouch.baseY;
            let dist = Math.hypot(dx, dy);

            if (dist > maxDrag) {
                dx = (dx / dist) * maxDrag;
                dy = (dy / dist) * maxDrag;
            }
            shootingTouch.x = shootingTouch.baseX + dx;
            shootingTouch.y = shootingTouch.baseY + dy;
        }
    }
    processTouchInput();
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
    processTouchInput();
}

export function processTouchInput() {
    if (!showTouchControls) {
        analogMove.x = 0;
        analogMove.y = 0;
        analogMove.active = false;
        analogAim.active = false;
        return;
    }

    const dragRadius = (touchControlRadius - touchNubRadius) * BALANCE.touch.dragRadiusMultiplier;

    if (movementTouch.active) {
        const dx = movementTouch.x - movementTouch.baseX;
        const dy = movementTouch.y - movementTouch.baseY;
        const shaped = shapeStick(dx, dy, dragRadius);
        analogMove.x = shaped.x;
        analogMove.y = shaped.y;
        analogMove.active = shaped.magnitude > 0;
    } else {
        analogMove.x = 0;
        analogMove.y = 0;
        analogMove.active = false;
    }

    if (shootingTouch.active) {
        const dx = shootingTouch.x - shootingTouch.baseX;
        const dy = shootingTouch.y - shootingTouch.baseY;
        const shaped = shapeStick(dx, dy, dragRadius);
        if (shaped.magnitude > 0) {
            analogAim.angle = Math.atan2(dy, dx);
            analogAim.active = true;
        } else {
            analogAim.active = false;
        }
    } else {
        analogAim.active = false;
    }
}

export function updateToggleTouchButtonText() {
    toggleTouchButton.textContent = showTouchControls ? "Hide Touch Controls" : "Show Touch Controls";
    touchControlsCanvas.style.display = showTouchControls ? 'block' : 'none';
    if (typeof document !== 'undefined' && document.body) {
        document.body.classList.toggle('touch-controls-active', showTouchControls);
    }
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
    if (e.code === 'Space' || e.key === ' ' || e.key === 'b' || e.key === 'B') {
        if (typeof document !== 'undefined' && (e.target === document.body || e.target === document.documentElement)) {
            e.preventDefault();
        }
    }
    keys[e.key] = true;
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});


export function initTouchControls(canvasEl = null) {
    if (typeof document !== 'undefined' && document.body) {
        document.body.classList.toggle('touch-controls-active', showTouchControls);
    }
    const targetCanvas = canvasEl || (typeof document !== 'undefined' ? document.getElementById('touchControlsCanvas') : null);
    if (targetCanvas) {
        targetCanvas.addEventListener('touchstart', handleTouchStart, { passive: false });
        targetCanvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        targetCanvas.addEventListener('touchend', handleTouchEnd, { passive: false });
        targetCanvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });
    }
}
