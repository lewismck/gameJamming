class PowerUp extends GameObject {
    constructor(x, y, type = 'curtainShot') {
        const size = 20;
        super(x - size / 2, y - size / 2, size, size, 'white');
        this.type = type;
        this.animationTimer = 0;
        this.rainbowColors = ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3'];
        this.healthColor = '#4ADE80';
        this.shieldColor = '#60A5FA';
        this.speedY = 1;
    }

    update() {
        this.y += this.speedY;
        if (this.type === 'curtainShot') {
            this.animationTimer = (this.animationTimer + 1) % (this.rainbowColors.length * 10);
            this.color = this.rainbowColors[Math.floor(this.animationTimer / 10)];
        } else if (this.type === 'healthBoost') {
            this.color = this.healthColor;
        } else if (this.type === 'shield') {
            this.color = this.shieldColor;
        }


        if (this.y > gameCanvasHeight + this.height) {
            this.active = false;
        }
    }

    draw(context) {
        if (!this.active) return;
        context.fillStyle = this.color;
        context.fillRect(this.x, this.y, this.width, this.height);

        if (this.type === 'curtainShot') {
            context.strokeStyle = 'rgba(255, 255, 255, 0.7)';
            context.lineWidth = 2;
            const pulseFactor = Math.abs(Math.sin(Date.now() / 200));
            context.strokeRect(this.x - pulseFactor, this.y - pulseFactor, this.width + pulseFactor * 2, this.height + pulseFactor * 2);
        } else if (this.type === 'healthBoost') {
            context.fillStyle = 'white';
            const barWidth = this.width / 5;
            const barHeight = this.height * 0.6;
            context.fillRect(this.x + this.width / 2 - barWidth / 2, this.y + this.height / 2 - barHeight / 2, barWidth, barHeight);
            context.fillRect(this.x + this.width / 2 - barHeight / 2, this.y + this.height / 2 - barWidth / 2, barHeight, barWidth);
        } else if (this.type === 'shield') {
            context.strokeStyle = 'white';
            context.lineWidth = 2;
            context.beginPath();
            context.arc(this.x + this.width / 2, this.y + this.height / 2, this.width * 0.35, 0, Math.PI * 2);
            context.stroke();
        }
    }
}
