// Canvas Dimensions (Mutable, in logical CSS pixels)
export let gameCanvasWidth = 800;
export let gameCanvasHeight = 600;

export const REFERENCE_AREA = 800 * 600;
export const MIN_ASPECT_RATIO = 9 / 20; // 0.45 (tall portrait phone)
export const MAX_ASPECT_RATIO = 4 / 3;  // 1.333 (desktop landscape)
export const MAX_PLAYFIELD_WIDTH = 900;
export const MAX_PLAYFIELD_HEIGHT = 1000;

export let playfieldScale = { spawn: 1, speedY: 1 };

export function setPlayfieldScale(width, height) {
    const area = Math.max(1, width * height);
    const spawn = Math.max(0.6, Math.min(1.3, Math.sqrt(area / REFERENCE_AREA)));
    const speedY = Math.max(0.8, Math.min(1.5, height / 600));
    playfieldScale = { spawn, speedY };
    return playfieldScale;
}

export function setGameCanvasDimensions(width, height) {
    gameCanvasWidth = width;
    gameCanvasHeight = height;
    setPlayfieldScale(width, height);
}

// Touch Controls
export const touchControlsHeight = 150;
export const touchControlRadius = 50;
export const touchNubRadius = 20;
export const touchControlAlpha = 0.6;

// Pride Flag Colors
export const PAN_COLORS = [
    'rgb(255, 33, 140)',  // Pink
    'rgb(255, 216, 0)',   // Yellow
    'rgb(33, 177, 255)'   // Blue
];
export const PROGRESS_PRIDE_COLORS = [
    'rgb(228, 3, 3)',      // Red
    'rgb(255, 140, 0)',   // Orange
    'rgb(255, 255, 0)',   // Yellow
    'rgb(0, 128, 38)',     // Green
    'rgb(36, 64, 142)',     // Blue
    'rgb(115, 41, 130)',    // Indigo
    'rgb(255, 255, 255)',    // White
    'rgb(255, 175, 200)',  // Pink
    'rgb(116, 215, 238)',   // Light Blue
    'rgb(97, 57, 21)',      // Brown
    'rgb(0, 0, 0)'       // Black
];
export const TRANS_PRIDE_COLORS = [
    'rgb(91, 206, 250)',      // Light Blue
    'rgb(245, 169, 184)',     // Pink
    'rgb(255, 255, 255)'      // White
];
export const POLY_PRIDE_COLORS = [
    'rgb(0, 0, 255)',         // Blue
    'rgb(255, 0, 0)',         // Red
    'rgb(0, 0, 0)',           // Black
    'rgb(255, 255, 0)'        // Gold/Yellow
];
export const ACE_PRIDE_COLORS = [
    'rgb(0, 0, 0)',           // Black
    'rgb(163, 163, 163)',     // Grey
    'rgb(255, 255, 255)',     // White
    'rgb(128, 0, 128)'        // Purple
];
export const NB_PRIDE_COLORS = [
    'rgb(252, 244, 52)',      // Yellow
    'rgb(255, 255, 255)',     // White
    'rgb(156, 89, 209)',      // Purple
    'rgb(0, 0, 0)'            // Black
];

export const ALL_PRIDE_FLAGS = [
    PAN_COLORS,
    PROGRESS_PRIDE_COLORS,
    TRANS_PRIDE_COLORS,
    POLY_PRIDE_COLORS,
    ACE_PRIDE_COLORS,
    NB_PRIDE_COLORS
];

export const FUN_PLANET_COLORS = [
    '#FF69B4', '#DA70D6', '#BA55D3', '#9370DB', '#8A2BE2',
    '#00FA9A', '#00FF7F', '#7CFC00', '#32CD32', '#228B22',
    '#1E90FF', '#4169E1', '#0000CD', '#FF8C00', '#FFA500'
];

// Gemini API
export const GEMINI_API_KEY = "";
export const GEMINI_API_URL_FLASH = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

// Game Settings
export const MULTIPLIER_THRESHOLDS = [
    { kills: 20, multiplier: 5 },
    { kills: 15, multiplier: 4 },
    { kills: 10, multiplier: 3 },
    { kills: 5, multiplier: 2 },
    { kills: 0, multiplier: 1 }
];
export const MAX_MULTIPLIER = 5;

export const baseEnemySpawnInterval = 150;
export const minEnemySpawnInterval = 50;
export const baseEnemyBulletSpeed = 2;
export const maxEnemyBulletSpeed = 5;
export const baseEnemyHealth = 1;
export let playerMaxHealth = 3;

export function setPlayerMaxHealth(health) {
    playerMaxHealth = health;
}

export const maxEnemyHealth = 5;
export const playerBulletCooldown = 12;
export const powerUpSpawnChance = 0.15;
export const starSpawnInterval = 5;
export const planetSpawnInterval = 900;
export const screenFlashDuration = 10;
export const heavyEnemySpawnChance = 0.25;
export const enemyShapes = ['square', 'triangle', 'oblongRectangle'];
export const enemyHitFlashDuration = 5;
export const shieldDuration = 600;
export const beamDuration = 300;
export const randomShieldSpawnInterval = 1800;
export const bossHealthMultiplier = 10;
export const bossBaseScore = 2000;
export const bossSpawnDifficultyThreshold = 3600;


//Game text
export const TOUCH_CONTROLS_TEXT = `<strong>Left Stick</strong> to Move, <strong>Right Stick</strong> to Shoot.<br>Survive the onslaught!`;
export const WASD_CONTROLS_TEXT = `<strong>WASD</strong> to Move, <strong>Arrow Keys</strong> to Shoot.<br>Survive the onslaught!`;
export const KEYBOARD_INSTRUCTIONS_TEXT = `<p><strong>Keyboard:</strong></p><p><strong>WASD:</strong> to Move</p><p><strong>Arrow Keys:</strong> to Shoot</p>`;
export const TOUCH_INSTRUCTIONS_TEXT = `<p><strong>Touch Controls:</strong></p><p><strong>Left Circle:</strong> Drag to Move</p><p><strong>Right Circle:</strong> Drag to Shoot</p>`;
