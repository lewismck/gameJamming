export function calculateScoreMultiplier(consecutiveKills, thresholds, maxMultiplier) {
    for (const threshold of thresholds) {
        if (consecutiveKills >= threshold.kills) {
            return Math.min(threshold.multiplier, maxMultiplier);
        }
    }
    return 1;
}