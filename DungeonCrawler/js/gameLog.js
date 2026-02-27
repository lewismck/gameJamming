export class GameLog {
    static logMessage(message) {
        const content = document.getElementById('game-log-content');
        if (!content) return;

        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
        const entry = document.createElement('div');
        entry.textContent = `[${time}] ${message}`;
        content.appendChild(entry);

        // Auto-scroll to bottom of log
        content.scrollTop = content.scrollHeight;
    }

    static reset() {
        const content = document.getElementById('game-log-content');
        if (!content) return;

        content.innerHTML = '';
    }
}
