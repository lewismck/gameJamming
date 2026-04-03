class StatsManager {
    constructor() {
        this.storageKey = 'bulletHeckStats';
        this.currentStats = this.getEmptyStats();
        this.allTimeStats = this.loadStats();
    }

    getEmptyStats() {
        return {
            damageDealt: 0,
            damageTaken: 0,
            powerUpsCollected: 0,
            enemiesKilled: 0,
            bossesKilled: 0,
            difficultyReached: 0,
            score: 0
        };
    }

    getEmptyAllTimeStats() {
        return {
            damageDealt: 0,
            damageTaken: 0,
            powerUpsCollected: 0,
            enemiesKilled: 0,
            bossesKilled: 0,
            gamesPlayed: 0,
            highestScore: 0,
            maxDifficultyReached: 0
        };
    }

    loadStats() {
        const stored = localStorage.getItem(this.storageKey);
        if (stored) {
            return JSON.parse(stored);
        }
        return this.getEmptyAllTimeStats();
    }

    saveStats() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.allTimeStats));
    }

    resetCurrentStats() {
        this.currentStats = this.getEmptyStats();
    }

    resetAllTimeStats() {
        this.allTimeStats = this.getEmptyAllTimeStats();
        this.saveStats();
    }

    track(stat, value) {
        if (this.currentStats.hasOwnProperty(stat)) {
            this.currentStats[stat] += value;
        }
    }

    saveGame(finalScore, finalDifficulty) {
        this.currentStats.score = finalScore;
        this.currentStats.difficultyReached = finalDifficulty;

        this.allTimeStats.gamesPlayed++;
        this.allTimeStats.damageDealt += this.currentStats.damageDealt;
        this.allTimeStats.damageTaken += this.currentStats.damageTaken;
        this.allTimeStats.powerUpsCollected += this.currentStats.powerUpsCollected;
        this.allTimeStats.enemiesKilled += this.currentStats.enemiesKilled;
        this.allTimeStats.bossesKilled += this.currentStats.bossesKilled;

        let newHighScore = false;
        if (finalScore > this.allTimeStats.highestScore) {
            this.allTimeStats.highestScore = finalScore;
            newHighScore = true;
        }

        if (finalDifficulty > this.allTimeStats.maxDifficultyReached) {
            this.allTimeStats.maxDifficultyReached = finalDifficulty;
        }

        this.saveStats();

        return {
            newHighScore: newHighScore,
            gamesPlayed: this.allTimeStats.gamesPlayed
        };
    }

    getStats() {
        return {
            current: this.currentStats,
            allTime: this.allTimeStats
        };
    }
}

export const statsManager = new StatsManager();
