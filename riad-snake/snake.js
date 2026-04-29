
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const currentPlayerNameEl = document.getElementById('currentPlayerName');
const currentIDEl = document.getElementById('currentID');

let players = [];
let currentPlayer = null;
let currentPlayerId = null;

let snake = [{x: 640, y: 360}];
let dx = 20;
let dy = 0;
let food = {x: 800, y: 400};
let score = 0;
let gameOver = false;
let started = false;
let gameSpeed = 110;
let lastMoveTime = 0;

const gridSize = 20;
const tileCount = {x: canvas.width / gridSize, y: canvas.height / gridSize};

async function apiCall(action, data = {}) {
    const formData = new FormData();
    Object.keys(data).forEach(key => formData.append(key, data[key]));
    const res = await fetch(`api.php?action=${action}`, { method: 'POST', body: formData });
    return res.json();
}

async function loadPlayers() {
    const data = await apiCall('get_leaderboard');
    players = data;
}

async function addNewPlayer() {
    const name = prompt("Введите имя нового игрока:");
    if (!name) return;
    const result = await apiCall('add_player', { name: name.trim() });
    if (result.success) {
        alert(`Игрок "${result.name}" добавлен! ID: ${result.id}`);
        await loadPlayers();
        selectPlayer(result.id);
    } else alert(result.message || 'Ошибка');
}

async function selectPlayer(id) {
    const player = players.find(p => p.id === id);
    if (!player) return alert("Игрок не найден!");
    currentPlayer = player;
    currentPlayerId = id;
    currentPlayerNameEl.textContent = player.name;
    currentIDEl.textContent = id;
    resetGame();
}

async function changePlayer() {
    await loadPlayers();
    let text = "Выберите ID игрока:\n\n";
    players.forEach(p => text += `${p.id}. ${p.name} — ${p.score}\n`);
    const id = parseInt(prompt(text));
    if (id) selectPlayer(id);
}

async function saveScoreIfBetter() {
    if (!currentPlayer || score <= currentPlayer.score) return;
    await apiCall('update_score', { id: currentPlayer.id, score: score });
    currentPlayer.score = score;
    await loadPlayers();
}

function generateFood() {
    food = {
        x: Math.floor(Math.random() * tileCount.x) * gridSize,
        y: Math.floor(Math.random() * tileCount.y) * gridSize
    };
    for (let segment of snake) {
        if (segment.x === food.x && segment.y === food.y) return generateFood();
    }
}

function gameLoop(timestamp) {
    if (!started || gameOver) {
        requestAnimationFrame(gameLoop);
        return;
    }

    if (timestamp - lastMoveTime < gameSpeed) {
        requestAnimationFrame(gameLoop);
        return;
    }
    lastMoveTime = timestamp;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    if (head.x < 0 || head.x >= canvas.width || head.y < 0 || head.y >= canvas.height) gameOver = true;
    for (let segment of snake) {
        if (head.x === segment.x && head.y === segment.y) gameOver = true;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
        score++;
        scoreEl.textContent = score;
        generateFood();
        if (score % 5 === 0 && gameSpeed > 50) gameSpeed -= 7;
    } else {
        snake.pop();
    }

    // ====================== НОВАЯ КРУТАЯ ВИЗУАЛКА ======================
    // Тёмный киберпанк фон
    ctx.fillStyle = '#0a0a1f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Лёгкая неоновая сетка
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Змейка — неоновый градиент + мощное свечение
    ctx.shadowBlur = 30;
    for (let i = 0; i < snake.length; i++) {
        const intensity = i === 0 ? 1 : (1 - i / snake.length * 0.6);
        ctx.shadowColor = '#00f5ff';
        ctx.fillStyle = `rgba(0, 245, 255, ${intensity})`;
        ctx.fillRect(snake[i].x + 1, snake[i].y + 1, gridSize - 2, gridSize - 2);
    }
    ctx.shadowBlur = 0;

    // Голова змейки (ещё ярче)
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 40;
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(snake[0].x + 1, snake[0].y + 1, gridSize - 2, gridSize - 2);
    ctx.shadowBlur = 0;

    // Еда — яркая пульсирующая
    const pulse = Math.sin(timestamp / 150) * 3 + 4;
    ctx.shadowColor = '#ff0088';
    ctx.shadowBlur = 35 + pulse;
    ctx.fillStyle = '#ff0088';
    ctx.fillRect(food.x + 2, food.y + 2, gridSize - 4, gridSize - 4);
    ctx.shadowBlur = 0;

    if (gameOver) {
        saveScoreIfBetter();
        // Game Over экран (тот же стиль, что во Flappy)
        ctx.fillStyle = 'rgba(5, 10, 40, 0.92)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.shadowColor = '#ff0044';
        ctx.shadowBlur = 80;
        ctx.fillStyle = '#ff0044';
        ctx.font = 'bold 108px Press Start 2P';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width/2, 115);
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 44px Press Start 2P';
        ctx.fillText(`СЧЁТ: ${score}`, canvas.width/2, 185);

        if (currentPlayer && score > currentPlayer.score) {
            ctx.shadowColor = '#00ffaa';
            ctx.shadowBlur = 50;
            ctx.fillStyle = '#00ffaa';
            ctx.fillText('НОВЫЙ РЕКОРД!', canvas.width/2, 235);
            ctx.shadowBlur = 0;
        }

        // Таблица лидеров
        const panelX = 100, panelY = 195, panelW = 1080, panelH = 530;
        const grad = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
        grad.addColorStop(0, 'rgba(12, 24, 51, 0.88)');
        grad.addColorStop(1, 'rgba(30, 42, 79, 0.88)');
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(panelX + 18, panelY + 18, panelW - 36, panelH - 36, 28);
        ctx.stroke();

        ctx.shadowColor = '#ffeb3b';
        ctx.shadowBlur = 35;
        ctx.fillStyle = '#ffeb3b';
        ctx.font = 'bold 42px Press Start 2P';
        ctx.textAlign = 'center';
        ctx.fillText('🏆 ТАБЛИЦА ЛИДЕРОВ 🏆', canvas.width / 2, panelY + 64);
        ctx.shadowBlur = 0;

        const sorted = [...players].sort((a, b) => b.score - a.score);
        ctx.textAlign = 'left';
        ctx.font = 'bold 43px Press Start 2P';

        for (let i = 0; i < 10 && i < sorted.length; i++) {
            const entry = sorted[i];
            const baseY = panelY + 118 + i * 37.5;

            if (i > 0) {
                ctx.strokeStyle = 'rgba(255,255,255,0.1)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(panelX + 35, baseY - 36);
                ctx.lineTo(panelX + panelW - 35, baseY - 36);
                ctx.stroke();
            }

            let rankText = `${i + 1}.`;
            let rankColor = '#e0e0ff';
            if (i === 0) { rankColor = '#ffd700'; rankText = '🥇'; }
            else if (i === 1) { rankColor = '#c0c0c0'; rankText = '🥈'; }
            else if (i === 2) { rankColor = '#cd7f32'; rankText = '🥉'; }

            ctx.fillStyle = rankColor;
            ctx.fillText(rankText, panelX + 55, baseY);

            const fullName = `${entry.name} (ID ${entry.id})`;
            ctx.fillStyle = (currentPlayer && entry.id === currentPlayer.id) ? '#ffd700' : '#e0e0ff';
            ctx.fillText(fullName, panelX + 185, baseY);

            ctx.textAlign = 'right';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(entry.score.toString(), panelX + panelW - 55, baseY);
            ctx.textAlign = 'left';
        }

        ctx.shadowColor = '#ff3366';
        ctx.shadowBlur = 55;
        ctx.fillStyle = '#ff3366';
        ctx.font = 'bold 38px Press Start 2P';
        ctx.textAlign = 'center';
        ctx.fillText('ПРОБЕЛ — НОВАЯ ИГРА', canvas.width/2, 705);
        ctx.shadowBlur = 0;
    }

    requestAnimationFrame(gameLoop);
}

function resetGame() {
    snake = [{x: 640, y: 360}];
    dx = 20; dy = 0;
    score = 0;
    scoreEl.textContent = '0';
    gameOver = false;
    started = false;
    gameSpeed = 110;
    generateFood();
}

document.addEventListener('keydown', e => {
    if (gameOver && e.code === 'Space') { resetGame(); return; }
    if (!started && e.code === 'Space') { started = true; return; }

    switch (e.key) {
        case 'ArrowUp': case 'w': case 'W': if (dy !== 20) { dx = 0; dy = -20; } break;
        case 'ArrowDown': case 's': case 'S': if (dy !== -20) { dx = 0; dy = 20; } break;
        case 'ArrowLeft': case 'a': case 'A': if (dx !== 20) { dx = -20; dy = 0; } break;
        case 'ArrowRight': case 'd': case 'D': if (dx !== -20) { dx = 20; dy = 0; } break;
    }
});

loadPlayers().then(() => {
    generateFood();
    gameLoop(0);
});