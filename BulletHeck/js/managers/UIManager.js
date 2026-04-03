export class UIManager {
    constructor() {
        this.scoreDisplay = document.getElementById('score');
        this.multiplierDisplay = document.getElementById('multiplier');
        this.healthDisplay = document.getElementById('health');
        this.powerUpStatusDisplay = document.getElementById('powerUpStatus');

        this.messageOverlay = document.getElementById('messageOverlay');
        this.messageTitle = document.getElementById('messageTitle');
        this.messageText = document.getElementById('messageText');
        this.restartButton = document.getElementById('restartButton');
        this.geminiAdviceOutput = document.getElementById('geminiAdviceOutput');
        this.loreButton = document.getElementById('loreButton');
        this.titleScreenButton = document.getElementById('titleScreenButton');
        this.toggleTouchButton = document.getElementById('toggleTouchButton');
        this.infoButton = document.getElementById('infoButton');
        this.instructionsOverlay = document.getElementById('instructionsOverlay');
        this.instructionsText = document.getElementById('instructionsText');
        this.closeInstructionsButton = document.getElementById('closeInstructionsButton');

        this.statsOverlay = document.getElementById('statsOverlay');
        this.statsButton = document.getElementById('statsButton');
        this.resetStatsButton = document.getElementById('resetStatsButton');
        this.closeStatsButton = document.getElementById('closeStatsButton');

        this.resetConfirmationOverlay = document.getElementById('resetConfirmationOverlay');
        this.confirmResetButton = document.getElementById('confirmResetButton');
        this.cancelResetButton = document.getElementById('cancelResetButton');

        // Stats Elements
        this.statLastScore = document.getElementById('statLastScore');
        this.statLastKills = document.getElementById('statLastKills');
        this.statLastBossesKilled = document.getElementById('statLastBossesKilled');
        this.statLastDifficulty = document.getElementById('statLastDifficulty');
        this.statLastDamageDealt = document.getElementById('statLastDamageDealt');
        this.statLastDamageTaken = document.getElementById('statLastDamageTaken');
        this.statLastPowerUps = document.getElementById('statLastPowerUps');

        this.statAllTimeHighScore = document.getElementById('statAllTimeHighScore');
        this.statAllTimeGamesPlayed = document.getElementById('statAllTimeGamesPlayed');
        this.statAllTimeKills = document.getElementById('statAllTimeKills');
        this.statAllTimeBossesKilled = document.getElementById('statAllTimeBossesKilled');
        this.statAllTimeMaxDifficulty = document.getElementById('statAllTimeMaxDifficulty');
        this.statAllTimeDamageDealt = document.getElementById('statAllTimeDamageDealt');
        this.statAllTimeDamageTaken = document.getElementById('statAllTimeDamageTaken');
        this.statAllTimePowerUps = document.getElementById('statAllTimePowerUps');
    }

    updateScoreDisplay(score, multiplier) {
        this.scoreDisplay.textContent = `Score: ${score}`;
        if (multiplier > 1) {
            this.multiplierDisplay.textContent = `x${multiplier}`;
        } else {
            this.multiplierDisplay.textContent = '';
        }
    }

    updateHealthDisplay(playerHealth, maxHealth) {
        let hearts = '';
        if (maxHealth > 4) {
            hearts = `❤️x${playerHealth}`;
        } else {
            for (let i = 0; i < maxHealth; i++) {
                hearts += (i < playerHealth) ? '❤️' : '🖤';
            }
        }
        this.healthDisplay.textContent = `Health: ${hearts}`;
    }

    updatePowerUpStatusDisplay(player, currentPrideFlagColors) {
        let statusText = "No Power-Up";
        let statusColor = "#F472B6"; // Default pink for curtain

        if (player && player.hasShield) {
            const timeLeft = Math.ceil(player.shieldTimer / 60);
            statusText = `SHIELD: ${timeLeft}s`;
            statusColor = "#60A5FA"; // Blue for shield status text
        } else if (player && player.hasBeamPowerUp) {
            const timeLeft = Math.ceil(player.beamTimer / 60);
            statusText = `BEAM: ${timeLeft}s`;
            statusColor = "#06b6d4"; // Cyan for beam
        } else if (player && player.hasCurtainPowerUp) {
            const timeLeft = Math.ceil(player.powerUpTimer / 60);
            statusText = `PRIDE POWER${player.hasOmniFire ? ' + OMNI' : ''}: ${timeLeft}s`; 
            statusColor = currentPrideFlagColors.length > 0 ? currentPrideFlagColors[0] : "#F472B6";
        }
        this.powerUpStatusDisplay.textContent = statusText;
        this.powerUpStatusDisplay.style.color = statusColor;
    }

    showStartScreen(gameCanvas) {
        this.messageTitle.textContent = 'Bullet Heck';
        this.restartButton.textContent = 'Start Game';
        this.restartButton.style.display = 'inline-block';
        this.titleScreenButton.style.display = 'none';
        this.toggleTouchButton.style.display = 'inline-block';
        this.infoButton.style.display = 'inline-block';
        this.statsButton.style.display = 'inline-block';
        this.geminiAdviceOutput.style.display = 'none';
        this.messageOverlay.style.display = 'flex';
        document.getElementById('newHighScoreMessage').style.display = 'none';
        this.instructionsOverlay.style.display = 'none';
        this.statsOverlay.style.display = 'none';

        gameCanvas.classList.remove('rainbow-border-active');
        gameCanvas.classList.remove('pan-shield-border-active');
    }

    showGameOverScreen(score, difficultyTimer, gameCanvas, isNewHighScore, showNewHighScoreMessage) {
        this.messageTitle.textContent = 'Game Over!';
        this.messageText.innerHTML = `Your final score: <strong>${score}</strong>. A difficulty of <strong>${difficultyTimer}</strong> reached. The void claims another...`;
        this.restartButton.textContent = 'Restart Game';
        this.restartButton.style.display = 'inline-block';
        this.titleScreenButton.style.display = 'inline-block';
        this.toggleTouchButton.style.display = 'inline-block';
        this.infoButton.style.display = 'inline-block';
        this.geminiAdviceOutput.style.display = 'none';
        this.messageOverlay.style.display = 'flex';
        
        gameCanvas.classList.remove('rainbow-border-active');
        gameCanvas.classList.remove('pan-shield-border-active');

        if (showNewHighScoreMessage) {
            document.getElementById('newHighScoreMessage').style.display = 'block';
        } else {
            document.getElementById('newHighScoreMessage').style.display = 'none';
        }

        this.statsButton.style.display = 'inline-block';
    }

    hideOverlays() {
        this.messageOverlay.style.display = 'none';
        this.instructionsOverlay.style.display = 'none';
        this.statsOverlay.style.display = 'none';
    }

    updateStatsUI(stats) {
        // Last Game
        this.statLastScore.textContent = stats.current.score;
        this.statLastKills.textContent = stats.current.enemiesKilled;
        this.statLastBossesKilled.textContent = stats.current.bossesKilled;
        this.statLastDifficulty.textContent = stats.current.difficultyReached;
        this.statLastDamageDealt.textContent = stats.current.damageDealt;
        this.statLastDamageTaken.textContent = stats.current.damageTaken;
        this.statLastPowerUps.textContent = stats.current.powerUpsCollected;

        // All Time
        this.statAllTimeHighScore.textContent = stats.allTime.highestScore;
        this.statAllTimeGamesPlayed.textContent = stats.allTime.gamesPlayed;
        this.statAllTimeKills.textContent = stats.allTime.enemiesKilled;
        this.statAllTimeBossesKilled.textContent = stats.allTime.bossesKilled;
        this.statAllTimeMaxDifficulty.textContent = stats.allTime.maxDifficultyReached;
        this.statAllTimeDamageDealt.textContent = stats.allTime.damageDealt;
        this.statAllTimeDamageTaken.textContent = stats.allTime.damageTaken;
        this.statAllTimePowerUps.textContent = stats.allTime.powerUpsCollected;
    }
}