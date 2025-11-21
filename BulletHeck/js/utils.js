function createHitParticles(x, y, color, count = 5) {
    for (let i = 0; i < count; i++) {
        const p = new Particle(x, y, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4,
            color, Math.random() * 2 + 1, 15 + Math.random() * 15);
        particles.push(p);
    }
}

async function callGeminiAPI(promptText, outputElement) {
    if (isFetchingGemini) return;
    isFetchingGemini = true;
    outputElement.innerHTML = '<div class="loading-spinner"></div>';

    const payload = {
        contents: [{ role: "user", parts: [{ text: promptText }] }]
    };

    try {
        const response = await fetch(GEMINI_API_URL_FLASH, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) {
            const errorData = await response.json();
            console.error("Gemini API Error:", errorData);
            outputElement.textContent = "Oops! The stars (or API keys) aren't aligned for wisdom right now. Try again later.";
            isFetchingGemini = false;
            return;
        }
        const result = await response.json();
        if (result.candidates && result.candidates.length > 0 &&
            result.candidates[0].content && result.candidates[0].content.parts &&
            result.candidates[0].content.parts.length > 0) {
            const text = result.candidates[0].content.parts[0].text;
            outputElement.textContent = text;
        } else {
            outputElement.textContent = "The void echoes... but offers no words. (No content received)";
            console.warn("Gemini API response structure unexpected:", result);
        }
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        outputElement.textContent = "A cosmic interference disrupted the message! Please check your connection.";
    } finally {
        isFetchingGemini = false;
    }
}

function calculateScoreMultiplier() {
    for (const threshold of MULTIPLIER_THRESHOLDS) {
        if (consecutiveKills >= threshold.kills) {
            return Math.min(threshold.multiplier, MAX_MULTIPLIER);
        }
    }
    return 1;
}
