const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startMenu = document.getElementById('start-menu');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreElement = document.getElementById('final-score');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');
const btnAngleLeft = document.getElementById('btn-angle-left');
const btnAngleRight = document.getElementById('btn-angle-right');
const btnLaunch = document.getElementById('btn-launch');
const toggleTouchStart = document.getElementById('toggle-touch-start');
const toggleTouchOver = document.getElementById('toggle-touch-over');


// Game constants
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 10;
const BALL_RADIUS = 8;
const BRICK_ROW_COUNT = 5;
const BRICK_COLUMN_COUNT = 9;
const ALL_BRICKS_PADDING = 10;
const CANVAS_MIN_WIDTH = 300; // Minimum width constraint from user request

// Dynamic variables calculated in resize()
let BRICK_WIDTH;
let BRICK_OFFSET_LEFT;
const BRICK_HEIGHT = 20;
const BRICK_PADDING = 10;
const BRICK_OFFSET_TOP = 30;

// Colors
const HUE_START = 0;
const HUE_STEP = 360 / BRICK_ROW_COUNT;

// Game state
let paddleX = (canvas.width - PADDLE_WIDTH) / 2;
let rightPressed = false;
let leftPressed = false;
let aPressed = false;
let dPressed = false;
let x = canvas.width / 2;
let y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS;
let launchAngle = -45 * (Math.PI / 180); // -45 degrees in radians
let dx = 4;
let dy = -4;
let score = 0;
let lives = 3;
let ballOnPaddle = true;
let gameState = 'MENU'; // MENU, PLAYING, GAMEOVER
let isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
let touchControlsEnabled = isTouchDevice;


// Bricks
const bricks = [];
for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
    bricks[c] = [];
    for (let r = 0; r < BRICK_ROW_COUNT; r++) {
        bricks[c][r] = { x: 0, y: 0, status: 1 };
    }
}

// Event listeners
document.addEventListener('keydown', keyDownHandler, false);
document.addEventListener('keyup', keyUpHandler, false);
document.addEventListener('mousemove', mouseMoveHandler, false);
// Touch events for paddle
document.addEventListener('touchmove', touchMoveHandler, { passive: false });
document.addEventListener('touchstart', touchMoveHandler, { passive: false });

// Button events
setupButtonEvents(btnAngleLeft, () => { aPressed = true; }, () => { aPressed = false; });
setupButtonEvents(btnAngleRight, () => { dPressed = true; }, () => { dPressed = false; });
btnLaunch.addEventListener('click', () => { ballOnPaddle = false; });
btnLaunch.addEventListener('touchstart', (e) => {
    e.preventDefault();
    ballOnPaddle = false;
});

// Swipe handling
let touchStartY = 0;
document.addEventListener('touchstart', (e) => {
    if (!touchControlsEnabled) return;
    touchStartY = e.changedTouches[0].clientY;
}, { passive: false }); // touchMoveHandler is already attached to touchstart, so we just add another listener or we could merge them. 
// Existing touchstart listener calls touchMoveHandler. Adding another is fine.

document.addEventListener('touchend', (e) => {
    if (!ballOnPaddle) return;
    const touchEndY = e.changedTouches[0].clientY;
    const deltaY = touchEndY - touchStartY;

    // Swipe UP (negative delta)
    if (deltaY < -50) { // Threshold 50px
        ballOnPaddle = false;
    }
}, { passive: false });

startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', startGame);

toggleTouchStart.addEventListener('click', toggleTouchControls);
toggleTouchOver.addEventListener('click', toggleTouchControls);

updateTouchToggleUI();

function toggleTouchControls() {
    touchControlsEnabled = !touchControlsEnabled;
    updateTouchToggleUI();
}

function updateTouchToggleUI() {
    const text = touchControlsEnabled ? "Touch Controls: ON" : "Touch Controls: OFF";
    toggleTouchStart.innerText = text;
    toggleTouchOver.innerText = text;
}

function startGame() {
    gameState = 'PLAYING';
    startMenu.style.display = 'none';
    gameOverScreen.style.display = 'none';

    // Reset game variables
    score = 0;
    lives = 3;
    resetBall();

    // Reset Bricks
    for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
        for (let r = 0; r < BRICK_ROW_COUNT; r++) {
            bricks[c][r].status = 1;
        }
    }

    draw();
}

function gameOver() {
    gameState = 'GAMEOVER';
    finalScoreElement.innerText = 'Final Score: ' + score;
    gameOverScreen.style.display = 'flex';
}

function resetBall() {
    ballOnPaddle = true;
    paddleX = (canvas.width - PADDLE_WIDTH) / 2;
    x = paddleX + PADDLE_WIDTH / 2;
    y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS;

    // Reset angle
    launchAngle = -45 * (Math.PI / 180);
    const speed = Math.sqrt(4 * 4 + 4 * 4);
    dx = speed * Math.cos(launchAngle);
    dy = speed * Math.sin(launchAngle);
}


function keyDownHandler(e) {
    if (e.key === 'Right' || e.key === 'ArrowRight') {
        rightPressed = true;
    } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
        leftPressed = true;
    } else if (e.code === 'Space' || e.key === ' ') {
        ballOnPaddle = false;
        e.preventDefault();
    } else if (e.key === 'a' || e.key === 'A') {
        aPressed = true;
    } else if (e.key === 'd' || e.key === 'D') {
        dPressed = true;
    }
}

function keyUpHandler(e) {
    if (e.key === 'Right' || e.key === 'ArrowRight') {
        rightPressed = false;
    } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
        leftPressed = false;
    } else if (e.key === 'a' || e.key === 'A') {
        aPressed = false;
    } else if (e.key === 'd' || e.key === 'D') {
        dPressed = false;
    }
}

function mouseMoveHandler(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const relativeX = (e.clientX - rect.left) * scaleX;

    if (relativeX > 0 && relativeX < canvas.width) {
        paddleX = relativeX - PADDLE_WIDTH / 2;
        // Clamp paddle to canvas
        if (paddleX < 0) paddleX = 0;
        if (paddleX + PADDLE_WIDTH > canvas.width) paddleX = canvas.width - PADDLE_WIDTH;
    }
}

function touchMoveHandler(e) {
    if (!touchControlsEnabled) return;

    // Allow default behavior for buttons (Start, Restart, Angle controls)
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;

    e.preventDefault(); // Prevent scrolling

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;

    // Use first touch
    const touchX = e.touches[0].clientX;
    const relativeX = (touchX - rect.left) * scaleX;

    // Allow swiping outside the canvas horizontally to still control paddle? 
    // The request said "swipe left and right", implying maybe anywhere?
    // But aligning logic usually expects it to be somewhat relative to the game.
    // However, if we clamp the paddle movement logic, we can accept 'relativeX' even if it's slightly outside, 
    // though the 'if' condition below restricts it.
    // The user asked "fit the canvas into as much... allow some space below... for player to swipe".
    // This implies they might swipe BELOW the canvas.
    // If they swipe below, 'touchX' is valid, 'rect.left' is valid.
    // We should allow control even if 'relativeX' is technically outside?
    // Current logic: if (relativeX > 0 && relativeX < canvas.width)
    // If user swipes far left/right, paddle stops. That's fine.

    // Let's remove the strict bounds check for INPUT, but rely on paddle clamping.
    // This makes it feel more responsive if you drift slightly off edge.

    paddleX = relativeX - PADDLE_WIDTH / 2;
    // Clamp paddle to canvas
    if (paddleX < 0) paddleX = 0;
    if (paddleX + PADDLE_WIDTH > canvas.width) paddleX = canvas.width - PADDLE_WIDTH;
}

function setupButtonEvents(btn, startAction, endAction) {
    const start = (e) => {
        e.preventDefault();
        startAction();
    };
    const end = (e) => {
        e.preventDefault();
        endAction();
    };

    btn.addEventListener('mousedown', start);
    btn.addEventListener('mouseup', end);
    btn.addEventListener('mouseleave', end);
    btn.addEventListener('touchstart', start);
    btn.addEventListener('touchend', end);
}

function toggleAngleButtons() {
    if (gameState === 'PLAYING' && ballOnPaddle && touchControlsEnabled) {
        btnAngleLeft.style.display = 'flex';
        btnAngleRight.style.display = 'flex';
        btnLaunch.style.display = 'flex';
    } else {
        btnAngleLeft.style.display = 'none';
        btnAngleRight.style.display = 'none';
        btnLaunch.style.display = 'none';
    }
}

function drawBall() {
    ctx.beginPath();
    ctx.arc(x, y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.closePath();
}

function drawPaddle() {
    ctx.beginPath();
    ctx.rect(paddleX, canvas.height - PADDLE_HEIGHT, PADDLE_WIDTH, PADDLE_HEIGHT);
    ctx.fillStyle = '#00feff'; // Neon blueish
    ctx.fill();
    ctx.closePath();
}

function drawBricks() {
    for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
        for (let r = 0; r < BRICK_ROW_COUNT; r++) {
            if (bricks[c][r].status === 1) {
                const brickX = c * (BRICK_WIDTH + BRICK_PADDING) + BRICK_OFFSET_LEFT;
                const brickY = r * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_OFFSET_TOP;
                bricks[c][r].x = brickX;
                bricks[c][r].y = brickY;

                const hue = (r * 40) % 360;
                ctx.beginPath();
                ctx.rect(brickX, brickY, BRICK_WIDTH, BRICK_HEIGHT);
                ctx.fillStyle = `hsl(${hue}, 70%, 50%)`;
                ctx.fill();
                ctx.closePath();
            }
        }
    }
}

function drawScore() {
    ctx.font = '16px Arial';
    ctx.fillStyle = '#fff';
    ctx.fillText('Score: ' + score, 8, 20);
}

function drawLives() {
    ctx.font = '16px Arial';
    ctx.fillStyle = '#fff';
    ctx.fillText('Lives: ' + lives, canvas.width - 65, 20);
}

function drawTrajectory() {
    if (!ballOnPaddle) return;

    let ghostX = x;
    let ghostY = y;
    let ghostDx = dx;
    let ghostDy = dy;

    ctx.beginPath();
    ctx.moveTo(ghostX, ghostY);

    // Limit steps to prevent infinite loops and performance issues
    for (let step = 0; step < 200; step++) {
        ghostX += ghostDx;
        ghostY += ghostDy;

        // Wall collisions
        if (ghostX + ghostDx > canvas.width - BALL_RADIUS || ghostX + ghostDx < BALL_RADIUS) {
            ghostDx = -ghostDx;
        }
        if (ghostY + ghostDy < BALL_RADIUS) {
            ghostDy = -ghostDy;
        } else if (ghostY + ghostDy > canvas.height - BALL_RADIUS) {
            ghostDy = -ghostDy;
        }

        // Brick collision simulation
        let hitBrick = false;
        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                const b = bricks[c][r];
                if (b.status === 1) {
                    if (ghostX > b.x && ghostX < b.x + BRICK_WIDTH && ghostY > b.y && ghostY < b.y + BRICK_HEIGHT) {
                        hitBrick = true;
                        // Don't need to resolve collision physics for ghost, just stop tracing
                    }
                }
            }
        }

        ctx.lineTo(ghostX, ghostY);

        if (hitBrick) {
            break;
        }
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.setLineDash([]); // Reset
    ctx.lineWidth = 1;   // Reset
}

function collisionDetection() {
    for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
        for (let r = 0; r < BRICK_ROW_COUNT; r++) {
            const b = bricks[c][r];
            if (b.status === 1) {
                if (x > b.x && x < b.x + BRICK_WIDTH && y > b.y && y < b.y + BRICK_HEIGHT) {
                    dy = -dy;
                    b.status = 0;
                    score++;
                    if (score === BRICK_ROW_COUNT * BRICK_COLUMN_COUNT) {
                        // For now just restart bricks, maybe add levels later
                        for (let c = 0; c < BRICK_COLUMN_COUNT; c++) {
                            for (let r = 0; r < BRICK_ROW_COUNT; r++) {
                                bricks[c][r].status = 1;
                            }
                        }

                        resetBall();
                    }
                }
            }
        }
    }
}

function draw() {
    toggleAngleButtons();
    if (gameState !== 'PLAYING') return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBricks();
    drawTrajectory();
    drawBall();
    drawPaddle();
    drawScore();
    drawLives();
    collisionDetection();

    // Wall collision
    if (x + dx > canvas.width - BALL_RADIUS || x + dx < BALL_RADIUS) {
        dx = -dx;
    }
    if (y + dy < BALL_RADIUS) {
        dy = -dy;
    } else if (y + dy > canvas.height - BALL_RADIUS) {
        if (x > paddleX && x < paddleX + PADDLE_WIDTH) {
            // Ball hit paddle
            // Add some English based on where it hit
            let hitPoint = x - (paddleX + PADDLE_WIDTH / 2);
            // Normalize hitPoint from -0.5 to 0.5 (approx)
            hitPoint = hitPoint / (PADDLE_WIDTH / 2);

            dx = hitPoint * 6; // max horizontal speed
            dy = -dy;
        } else {
            lives--;
            // Visual feedback
            canvas.classList.add('damage-flash');
            setTimeout(() => {
                canvas.classList.remove('damage-flash');
            }, 500);

            if (!lives) {
                gameOver();
            } else {
                resetBall();
            }
        }
    }

    // Paddle movement
    if (rightPressed && paddleX < canvas.width - PADDLE_WIDTH) {
        paddleX += 7;
    } else if (leftPressed && paddleX > 0) {
        paddleX -= 7;
    }

    if (ballOnPaddle) {
        // Adjust launch angle
        if (aPressed) {
            launchAngle -= 2 * (Math.PI / 180); // Move left (more negative) is counter-intuitive if 0 is right. 
            // 0 is Right. -90 is Up. -180 is Left.
            // Move Left means towards -180. Decreasing value.
        } else if (dPressed) {
            launchAngle += 2 * (Math.PI / 180); // Move Right means towards 0. Increasing value.
        }

        // Clamp angle (-170 to -10 degrees)
        const minAngle = -170 * (Math.PI / 180);
        const maxAngle = -10 * (Math.PI / 180);
        if (launchAngle < minAngle) launchAngle = minAngle;
        if (launchAngle > maxAngle) launchAngle = maxAngle;

        // Update launch vector
        const speed = Math.sqrt(4 * 4 + 4 * 4); // approx 5.65. Original dx=4, dy=-4.
        dx = speed * Math.cos(launchAngle);
        dy = speed * Math.sin(launchAngle);

        x = paddleX + PADDLE_WIDTH / 2;
        y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS;
    } else {
        x += dx;
        y += dy;
    }

    requestAnimationFrame(draw);
}

// Resize handling
function resizeCanvas() {
    const container = document.getElementById('game-container');
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    canvas.width = Math.max(containerWidth, CANVAS_MIN_WIDTH);
    canvas.height = containerHeight;

    // Recalculate Brick Width to fit columns
    // Total width available = canvas.width - (2 * ALL_BRICKS_PADDING)
    // Total padding between bricks = (BRICK_COLUMN_COUNT - 1) * BRICK_PADDING
    // Available for bricks = Total width available - Total padding between bricks
    const totalPaddingBetween = (BRICK_COLUMN_COUNT - 1) * BRICK_PADDING;
    const availableWidth = canvas.width - (2 * ALL_BRICKS_PADDING) - totalPaddingBetween;

    BRICK_WIDTH = Math.floor(availableWidth / BRICK_COLUMN_COUNT);

    // Recalculate Offset to center exactly
    const totalRowWidth = (BRICK_COLUMN_COUNT * BRICK_WIDTH) + totalPaddingBetween;
    BRICK_OFFSET_LEFT = (canvas.width - totalRowWidth) / 2;

    // Reposition paddle if it's outside
    if (paddleX > canvas.width - PADDLE_WIDTH) {
        paddleX = canvas.width - PADDLE_WIDTH;
    }

    // Consider resetting ball if in menu?
    if (gameState === 'MENU' || ballOnPaddle) {
        if (ballOnPaddle) {
            x = paddleX + PADDLE_WIDTH / 2;
            y = canvas.height - PADDLE_HEIGHT - BALL_RADIUS;
        }
    }
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas(); // Initial call

// Initial draw to clear/setup background (optional) or just wait for start
ctx.clearRect(0, 0, canvas.width, canvas.height);
drawBricks(); // Show bricks in interactions for visual interest? Or just black screen.
drawPaddle(); // Show paddle

