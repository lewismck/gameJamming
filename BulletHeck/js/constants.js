// Canvas Dimensions (Mutable)
let gameCanvasWidth = 800;
let gameCanvasHeight = 600;

// Touch Controls
const touchControlsHeight = 150;
const touchControlRadius = 50;
const touchNubRadius = 20;
const touchControlAlpha = 0.6;

// Pride Flag Colors
const PAN_COLORS = [
    'rgb(255, 33, 140)',  // Pink
    'rgb(255, 216, 0)',   // Yellow
    'rgb(33, 177, 255)'   // Blue
];
const PROGRESS_PRIDE_COLORS = [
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
const TRANS_PRIDE_COLORS = [
    'rgb(91, 206, 250)',      // Light Blue
    'rgb(245, 169, 184)',     // Pink
    'rgb(255, 255, 255)'      // White
];
const POLY_PRIDE_COLORS = [
    'rgb(0, 0, 255)',         // Blue
    'rgb(255, 0, 0)',         // Red
    'rgb(0, 0, 0)',           // Black
    'rgb(255, 255, 0)'        // Gold/Yellow
];
const ACE_PRIDE_COLORS = [
    'rgb(0, 0, 0)',           // Black
    'rgb(163, 163, 163)',     // Grey
    'rgb(255, 255, 255)',     // White
    'rgb(128, 0, 128)'        // Purple
];
const NB_PRIDE_COLORS = [
    'rgb(252, 244, 52)',      // Yellow
    'rgb(255, 255, 255)',     // White
    'rgb(156, 89, 209)',      // Purple
    'rgb(0, 0, 0)'            // Black
];

const ALL_PRIDE_FLAGS = [
    PAN_COLORS,
    PROGRESS_PRIDE_COLORS,
    TRANS_PRIDE_COLORS,
    POLY_PRIDE_COLORS,
    ACE_PRIDE_COLORS,
    NB_PRIDE_COLORS
];

const FUN_PLANET_COLORS = [
    '#FF69B4', '#DA70D6', '#BA55D3', '#9370DB', '#8A2BE2',
    '#00FA9A', '#00FF7F', '#7CFC00', '#32CD32', '#228B22',
    '#1E90FF', '#4169E1', '#0000CD', '#FF8C00', '#FFA500'
];

// Gemini API
const GEMINI_API_KEY = "";
const GEMINI_API_URL_FLASH = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

// Game Settings
const MULTIPLIER_THRESHOLDS = [
    { kills: 20, multiplier: 5 },
    { kills: 15, multiplier: 4 },
    { kills: 10, multiplier: 3 },
    { kills: 5, multiplier: 2 },
    { kills: 0, multiplier: 1 }
];
const MAX_MULTIPLIER = 5;

const baseEnemySpawnInterval = 180;
const minEnemySpawnInterval = 60;
const baseEnemyBulletSpeed = 2;
const maxEnemyBulletSpeed = 5;
const baseEnemyHealth = 1;
let playerMaxHealth = 3;
const maxEnemyHealth = 5;
const playerBulletCooldown = 15;
const powerUpSpawnChance = 0.25;
const starSpawnInterval = 5;
const planetSpawnInterval = 900;
const screenFlashDuration = 10;
const heavyEnemySpawnChance = 0.25;
const enemyShapes = ['square', 'triangle', 'oblongRectangle'];
const enemyHitFlashDuration = 5;
const shieldDuration = 600;
const randomShieldSpawnInterval = 1800;
const bossHealthMultiplier = 10;
const bossBaseScore = 2000;


//Game text
const TOUCH_CONTROLS_TEXT = `<strong>Left Stick</strong> to Move, <strong>Right Stick</strong> to Shoot.<br>Survive the onslaught!`;
const WASD_CONTROLS_TEXT = `<strong>WASD</strong> to Move, <strong>Arrow Keys</strong> to Shoot.<br>Survive the onslaught!`;
const KEYBOARD_INSTRUCTIONS_TEXT = `<p><strong>Keyboard:</strong></p><p><strong>WASD:</strong> to Move</p><p><strong>Arrow Keys:</strong> to Shoot</p>`;
const TOUCH_INSTRUCTIONS_TEXT = `<p><strong>Touch Controls:</strong></p><p><strong>Left Circle:</strong> Drag to Move</p><p><strong>Right Circle:</strong> Drag to Shoot</p>`;
