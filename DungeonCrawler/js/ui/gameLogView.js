export class GameLogView {
    constructor(doc = document) {
        this.content = doc.getElementById('game-log-content');
        this.doc = doc;
    }

    append(message) {
        if (!this.content) return;
        const time = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        });
        const entry = this.doc.createElement('div');
        entry.textContent = `[${time}] ${message}`;
        this.content.appendChild(entry);
        this.content.scrollTop = this.content.scrollHeight;
    }

    reset() {
        if (this.content) this.content.innerHTML = '';
    }
}
