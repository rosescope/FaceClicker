class GameScene extends Phaser.Scene {
    constructor() {
        super('gameScene');

        this.colors = ['blue', 'green', 'pink', 'purple', 'red', 'yellow'];
        this.shapes = ['circle', 'rhombus', 'square'];
        this.expressions = ['smile', 'frown', 'grimace'];
        this.faces = [];
    }

    preload() {
        this.load.setPath('./assets/');

        // Body assets
        for (let color of this.colors) {
            for (let shape of this.shapes) {
                this.load.image(color + '_' + shape, color + '_body_' + shape + '.png');
            }
        }

        // Face assets. These keys use the simpler names the game logic needs.
        this.load.image('smileFace', 'face_smile_open_eye.png');
        this.load.image('frownFace', 'face_frown_open_eye.png');
        this.load.image('grimaceFace', 'face_grimace_open_eye.png');
    }

    create() {
        this.score = 0;
        this.round = 1;
        this.timeLeft = 45;
        this.gameOver = false;

        this.targetColor = 'purple';
        this.targetExpression = 'smile';

        this.scoreText = this.add.text(20, 15, 'Score: 0', {
            fontSize: '24px',
            color: '#000000'
        });

        this.roundText = this.add.text(20, 45, 'Round: 1', {
            fontSize: '22px',
            color: '#000000'
        });

        this.timerText = this.add.text(650, 15, 'Time: 45', {
            fontSize: '24px',
            color: '#000000'
        });

        this.instructionText = this.add.text(400, 90, '', {
            fontSize: '28px',
            color: '#000000'
        });
        this.instructionText.setOrigin(0.5);

        this.feedbackText = this.add.text(400, 540, '', {
            fontSize: '26px',
            color: '#000000'
        });
        this.feedbackText.setOrigin(0.5);

        this.timerEvent = this.time.addEvent({
            delay: 1000,
            callback: this.tickTimer,
            callbackScope: this,
            loop: true
        });

        this.input.keyboard.on('keydown-SPACE', () => {
            if (this.gameOver) {
                this.scene.restart();
            }
        });

        this.startRound();
    }

    tickTimer() {
        if (this.gameOver) {
            return;
        }

        this.timeLeft--;
        this.timerText.setText('Time: ' + this.timeLeft);

        if (this.timeLeft <= 0) {
            this.endGame();
        }
    }

    startRound() {
        this.clearFaces();

        this.targetColor = Phaser.Utils.Array.GetRandom(this.colors);
        this.targetExpression = Phaser.Utils.Array.GetRandom(this.expressions);

        this.instructionText.setText(
            'Click all ' + this.targetColor + ' ' + this.targetExpression + ' faces'
        );

        this.roundText.setText('Round: ' + this.round);
        this.feedbackText.setText('');

        // Make sure there is at least one correct face each round.
        let correctCount = Phaser.Math.Between(2, 4);
        let totalFaces = Math.min(8 + this.round, 18);

        let faceData = [];

        for (let i = 0; i < correctCount; i++) {
            faceData.push({
                color: this.targetColor,
                shape: Phaser.Utils.Array.GetRandom(this.shapes),
                expression: this.targetExpression,
                correct: true
            });
        }

        while (faceData.length < totalFaces) {
            let color = Phaser.Utils.Array.GetRandom(this.colors);
            let expression = Phaser.Utils.Array.GetRandom(this.expressions);

            // Avoid accidentally making extra correct faces.
            if (color == this.targetColor && expression == this.targetExpression) {
                expression = this.getDifferentExpression(this.targetExpression);
            }

            faceData.push({
                color: color,
                shape: Phaser.Utils.Array.GetRandom(this.shapes),
                expression: expression,
                correct: false
            });
        }

        Phaser.Utils.Array.Shuffle(faceData);

        let positions = this.makePositions(totalFaces);

        for (let i = 0; i < faceData.length; i++) {
            this.createFace(positions[i].x, positions[i].y, faceData[i]);
        }
    }

    getDifferentExpression(expression) {
        let options = this.expressions.filter((item) => item != expression);
        return Phaser.Utils.Array.GetRandom(options);
    }

    makePositions(amount) {
        let positions = [];
        let columns = 6;
        let startX = 110;
        let startY = 170;
        let spacingX = 115;
        let spacingY = 105;

        for (let i = 0; i < amount; i++) {
            let col = i % columns;
            let row = Math.floor(i / columns);
            positions.push({
                x: startX + col * spacingX,
                y: startY + row * spacingY
            });
        }

        Phaser.Utils.Array.Shuffle(positions);
        return positions;
    }

    createFace(x, y, data) {
        let bodyKey = data.color + '_' + data.shape;
        let faceKey = data.expression + 'Face';

        let body = this.add.image(x, y, bodyKey);
        let face = this.add.image(x, y + 2, faceKey);

        body.setScale(0.8);
        face.setScale(0.8);

        let container = this.add.container(x, y, [body, face]);
        body.x = 0;
        body.y = 0;
        face.x = 0;
        face.y = 2;

        container.setSize(body.displayWidth, body.displayHeight);
        container.setInteractive();

        container.faceData = data;
        container.clicked = false;

        container.on('pointerdown', () => {
            this.handleFaceClick(container);
        });

        this.faces.push(container);
    }

    handleFaceClick(faceContainer) {
        if (this.gameOver || faceContainer.clicked) {
            return;
        }

        let data = faceContainer.faceData;

        if (data.color == this.targetColor && data.expression == this.targetExpression) {
            this.score += 10;
            this.feedbackText.setText('+10 Correct!');
            this.feedbackText.setColor('#008800');

            faceContainer.clicked = true;
            faceContainer.alpha = 0.25;
            faceContainer.disableInteractive();

            this.tweens.add({
                targets: faceContainer,
                scaleX: 1.2,
                scaleY: 1.2,
                alpha: 0,
                duration: 180,
                onComplete: () => {
                    faceContainer.destroy();
                }
            });
        } else {
            this.score -= 5;
            if (this.score < 0) {
                this.score = 0;
            }

            this.feedbackText.setText('-5 Wrong face!');
            this.feedbackText.setColor('#cc0000');

            this.tweens.add({
                targets: faceContainer,
                x: faceContainer.x + Phaser.Math.Between(-8, 8),
                duration: 50,
                yoyo: true,
                repeat: 2
            });
        }

        this.scoreText.setText('Score: ' + this.score);
        this.checkRoundComplete();
    }

    checkRoundComplete() {
        for (let face of this.faces) {
            if (!face.clicked) {
                let data = face.faceData;
                if (data.color == this.targetColor && data.expression == this.targetExpression) {
                    return;
                }
            }
        }

        this.round++;
        this.timeLeft += 5;
        this.feedbackText.setText('Round Clear! +5 seconds');
        this.feedbackText.setColor('#000088');

        this.time.delayedCall(850, () => {
            if (!this.gameOver) {
                this.startRound();
            }
        });
    }

    clearFaces() {
        for (let face of this.faces) {
            if (face) {
                face.destroy();
            }
        }
        this.faces = [];
    }

    endGame() {
        this.gameOver = true;
        this.clearFaces();

        this.instructionText.setText('GAME OVER');
        this.feedbackText.setText('Final Score: ' + this.score + '   Press Space to Restart');
        this.feedbackText.setColor('#000000');
    }
}
