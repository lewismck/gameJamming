export const GAME_DOM_FIXTURE = `
    <div class="game-ui">
        <div id="scoreContainer" class="score-container">
            <div id="score">Score: 0</div>
            <div id="multiplier" class="multiplier-text"></div>
        </div>
        <div id="powerUpStatus" class="power-up-status">No Power-Up</div>
        <div id="heckStatus" class="hud-heck-box">HECK</div>
        <div id="health">Health: ❤️❤️❤️</div>
    </div>
    <div id="gameContainer">
        <canvas id="gameCanvas"></canvas>
        <canvas id="touchControlsCanvas"></canvas>
        <div id="modChipsTray" class="mod-chips-tray" style="display:none;"></div>
    </div>
    <div id="messageOverlay" class="message-overlay overlay-common" style="display: none;">
        <h2 id="messageTitle">Game Over</h2>
        <div id="newHighScoreMessage" class="newHighScoreMessage">NEW HIGH SCORE!</div>
        <p id="messageText">Your final score: 0</p>
        <div id="geminiAdviceOutput" class="gemini-output" style="display:none;"></div>
        <div class="menu-buttons">
            <button id="restartButton">Restart Game</button>
            <button id="statsButton" class="secondary-button">Stats</button>
            <button id="titleScreenButton" class="secondary-button" style="display:none;">Return to Title</button>
            <button id="loreButton" class="gemini-button" style="display:none;">✨ Whispers from the Void</button>
            <button id="infoButton" class="secondary-button" style="display:none;">Info</button>
            <button id="settingsButton" class="secondary-button" type="button">Settings</button>
        </div>
    </div>
    <div id="settingsOverlay" class="overlay-common" style="display: none;">
        <h3>Settings</h3>
        <div class="menu-buttons">
            <button id="toggleTouchButton" class="secondary-button" type="button">Toggle Touch Controls</button>
            <button id="crtToggleButton" class="secondary-button" type="button">CRT FX: ON</button>
        </div>
        <button id="closeSettingsButton">Close</button>
    </div>
    <div id="instructionsOverlay" class="overlay-common" style="display: none;">
        <h3>How to Play</h3>
        <p id="instructionsText"></p>
        <canvas id="iconCurtain" width="40" height="40"></canvas>
        <canvas id="iconBeam" width="40" height="40"></canvas>
        <canvas id="iconHealth" width="40" height="40"></canvas>
        <canvas id="iconShield" width="40" height="40"></canvas>
        <button id="closeInstructionsButton">Close</button>
    </div>
    <div id="statsOverlay" class="overlay-common" style="display: none;">
        <span id="statLastScore">0</span>
        <span id="statLastKills">0</span>
        <span id="statLastBossesKilled">0</span>
        <span id="statLastDifficulty">0</span>
        <span id="statLastDamageDealt">0</span>
        <span id="statLastDamageTaken">0</span>
        <span id="statLastPowerUps">0</span>
        <span id="statAllTimeHighScore">0</span>
        <span id="statAllTimeGamesPlayed">0</span>
        <span id="statAllTimeKills">0</span>
        <span id="statAllTimeBossesKilled">0</span>
        <span id="statAllTimeMaxDifficulty">0</span>
        <span id="statAllTimeDamageDealt">0</span>
        <span id="statAllTimeDamageTaken">0</span>
        <span id="statAllTimePowerUps">0</span>
        <button id="resetStatsButton" class="warning-primary">Reset Stats</button>
        <button id="closeStatsButton">Close</button>
    </div>
    <div id="resetConfirmationOverlay" class="overlay-common" style="display: none;">
        <button id="confirmResetButton" class="warning-primary">Heck yeah!</button>
        <button id="cancelResetButton">No way!</button>
    </div>
    <div id="modDraftOverlay" style="display: none;"></div>
`;

const makeStub = () => new Proxy(function () {}, {
    get: (_t, prop) => {
        if (prop === 'addColorStop') return () => {};
        if (prop === 'width') return 0;
        if (prop === Symbol.toPrimitive) return () => 0;
        return makeStub();
    },
    apply: () => makeStub(),
    set: () => true,
});

export function createCanvasContextMock(canvasEl = null) {
    const state = {};
    return new Proxy(function () {}, {
        get: (_t, prop) => {
            if (prop === 'canvas') {
                return canvasEl || (typeof document !== 'undefined' ? document.createElement('canvas') : { width: 800, height: 600 });
            }
            if (prop in state) {
                return state[prop];
            }
            if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createConicGradient') {
                return () => ({
                    addColorStop: (_offset, color) => {
                        if (typeof color !== 'string' || !color.trim() || color === 'undefined' || color === 'null') {
                            throw new SyntaxError(`Failed to execute 'addColorStop' on 'CanvasGradient': The value provided ('${color}') could not be parsed as a color.`);
                        }
                    },
                });
            }
            if (prop === 'measureText') {
                return () => ({ width: 0, actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0 });
            }
            if (prop === 'getImageData') {
                return (_x = 0, _y = 0, w = 1, h = 1) => ({
                    data: new Uint8ClampedArray(Math.max(1, w) * Math.max(1, h) * 4),
                    width: w,
                    height: h,
                });
            }
            return makeStub();
        },
        set: (_t, prop, value) => {
            state[prop] = value;
            return true;
        },
        apply: () => makeStub(),
    });
}

export function installCanvasMock() {
    if (typeof HTMLCanvasElement !== 'undefined') {
        HTMLCanvasElement.prototype.getContext = function () {
            return createCanvasContextMock(this);
        };
    }
}

export function installGameDom() {
    if (typeof document !== 'undefined') {
        document.body.innerHTML = GAME_DOM_FIXTURE;
    }
    if (typeof globalThis !== 'undefined') {
        globalThis.innerWidth = 800;
        globalThis.innerHeight = 600;
        const store = new Map();
        globalThis.localStorage = {
            getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
            setItem: (k, v) => { store.set(String(k), String(v)); },
            removeItem: (k) => { store.delete(String(k)); },
            clear: () => { store.clear(); },
        };
    }
}

export function setupTestEnv() {
    installGameDom();
    installCanvasMock();
}

// Auto-initialize when helper is imported in a test environment
setupTestEnv();
