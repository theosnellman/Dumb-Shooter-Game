const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const restartButton = document.getElementById("restartButton");

const player = {
    x: 675,
    y: 225,
    width: 50,
    height: 50,
    speed: 250
};

let score = 0;
let highscore = Number(localStorage.getItem("highscore")) || 0;

let playerHealth = 100;
let maxPlayerHealth = 100;

let enemies = [];
let bullets = [];
let particles = [];

let wave = 0;
let enemiesToSpawn = 0;
let spawnTimer = 0;
let waveBreakTimer = 2;
let shootCooldown = 0;

let velocityY = 0;
const gravity = 1200;
const jumpStrength = 500;
let onGround = false;

const groundHeight = 70;
const groundY = canvas.height - groundHeight;

const mouse = {
    x: 0,
    y: 0,
    down: false
};

let gunImage;

let bgImage;

let goldBarImage;

let goldBars = [];

let centerX = 0
let centerY = 0

let directionX = 0;
let directionY = 0;

let lastTime = 0

const keys = {};

restartButton.addEventListener("click", function () {
    init();
    restartButton.style.display = "none";
    requestAnimationFrame(gameLoop);
});

window.addEventListener("keydown", function (event) {
    event.preventDefault();

    keys[event.code] = true;

    if ((event.code === "Space" || event.code === "KeyW") && onGround) {
    velocityY = -jumpStrength;
    onGround = false;

    playSound("sounds/jump.mp3")
}
});

window.addEventListener("keyup", function (event) {
    event.preventDefault();

    keys[event.code] = false;
});

window.addEventListener("mousemove", function (event) {
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    mouse.x = (event.clientX - rect.left) * scaleX;
    mouse.y = (event.clientY - rect.top) * scaleY;
});

canvas.addEventListener("mousedown", function (event) {
    if (event.button === 0) {
        mouse.down = true;
        shoot();
    }
});

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const image = new Image();

        image.addEventListener("load", () => resolve(image));
        image.addEventListener("error", reject);

        image.src = src;
    });
}


canvas.addEventListener("mouseup", function () {
    mouse.down = false;
});

function drawGround() {
    ctx.fillStyle = "#79502e";
    ctx.fillRect(0, groundY + 10, canvas.width, groundHeight);

    ctx.fillStyle = "#51c250";
    ctx.fillRect(0, groundY, canvas.width, 12);
}

function spawnGoldBars() {
    goldBars = [];

    for (let i = 0; i < 3; i++) {
        goldBars.push({
            x: 50 + Math.random() * (canvas.width - 100),
            y: groundY - 45
        });
    }
}

function drawPlayer() {
    centerX = player.x + player.width / 2;
    centerY = player.y + player.height / 2;

    const dx = mouse.x - centerX;
    const dy = mouse.y - centerY;

    const angle = Math.atan2(dy, dx);

    const length = Math.hypot(dx, dy);

    if (length > 0) {
        directionX = dx / length; directionY = dy / length;
    }

    ctx.save();

    ctx.translate(centerX, centerY);

    ctx.fillStyle = "white";
    ctx.font = "25px Arial";
    ctx.fillText("Johan B", -45, -40);

    ctx.fillStyle = "royalblue";
    ctx.fillRect(-player.width / 2, -player.height / 2, player.width, player.height);

    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(-12, -4, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(12, -4, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "black";
    ctx.beginPath();
    ctx.arc(-14, -6, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(14, -3, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(angle);

    if (mouse.x < centerX) {
    ctx.scale(1, -1);
}
    ctx.drawImage(gunImage, 20, -10, 40, 30)

    ctx.restore();
}

function drawEnemy(enemy) {
    const enemyCenterX = enemy.x + enemy.width / 2;
    const enemyCenterY = enemy.y + enemy.height / 2;

    ctx.save();
    ctx.translate(enemyCenterX, enemyCenterY);

    ctx.fillStyle = "white";
    ctx.font = "25px Arial";
    ctx.fillText("Bad Guy", -45, -40);

    ctx.fillStyle = "crimson";
    ctx.fillRect(-enemy.width / 2, -enemy.height / 2, enemy.width, enemy.height);


    //Eyes
    ctx.fillStyle = "white";

    ctx.beginPath();
    ctx.arc(-12, -4, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(12, -4, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "black";

    ctx.beginPath();
    ctx.arc(-14, -6, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(14, -3, 6, 0, Math.PI * 2);
    ctx.fill();


    //Mouth
    ctx.fillStyle = "white";
    ctx.fillRect(-14, 10, 28, 7);

    ctx.strokeStyle = "black";
    ctx.strokeRect(-14, 10, 7, 7);
    ctx.strokeRect(-8, 10, 7, 7);
    ctx.strokeRect(-1, 10, 7, 7);
    ctx.strokeRect(7, 10, 7, 7);


    //Eyebrows
    ctx.strokeStyle="black"
    ctx.lineWidth= 4;
    ctx.beginPath();
    ctx.moveTo(-20, -18)
    ctx.lineTo(-5, -14)
    ctx.stroke();

    ctx.lineWidth= 4;
    ctx.beginPath();
    ctx.moveTo(20, -18)
    ctx.lineTo(5, -14)
    ctx.stroke();


    //Healthbar
    ctx.fillStyle = "red";
    ctx.fillRect(-25, -35, 50, 7);

    ctx.fillStyle = "limegreen";
    ctx.fillRect(-25, -35, 50 * (enemy.health / enemy.maxHealth), 7);

    ctx.restore();
}

function createBloodParticles(enemy) {
    for (let i = 0; i < 10; i++) {
        particles.push({
            x: enemy.x + enemy.width / 2,
            y: enemy.y + enemy.height / 2,
            vx: (Math.random() - 0.5) * 250,
            vy: (Math.random() - 0.5) * 250,
            life: 0.4,
            maxLife: 0.4,
            size: Math.random() * 3 + 2
        });
    }
}

function updateParticles(deltaTime) {
    particles.forEach(p => {
        p.x += p.vx * deltaTime;
        p.y += p.vy * deltaTime;
        p.life -= deltaTime;
    });

    particles = particles.filter(p => p.life > 0);
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = "#9e2020";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.globalAlpha = 1;
}

function playSound(src) {
    const sound = new Audio(src);
    sound.volume = 0.5;
    sound.play();
}

function drawGoldbars(x, y,) {
    ctx.drawImage(goldBarImage, x, y, 45, 45);
}

function shoot() {
    if (shootCooldown > 0) return;

    shootCooldown = 0.50;

    const dx = mouse.x - centerX;
    const dy = mouse.y - centerY;
    const length = Math.hypot(dx, dy);

    if (length === 0) return;

    bullets.push({
        x: centerX,
        y: centerY,
        vx: (dx / length) * 800,
        vy: (dy / length) * 800,
        radius: 5
    });

    playSound("sounds/gunshot.mp3");
}

function drawBullets() {
    ctx.fillStyle = "yellow";

    for (const bullet of bullets) {
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawCursor() {
    ctx.beginPath();
    ctx.strokeStyle = "red"
    ctx.arc(mouse.x, mouse.y, 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(mouse.x - 12, mouse.y)
    ctx.lineTo(mouse.x + 12, mouse.y)
    ctx.closePath()
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(mouse.x, mouse.y - 12)
    ctx.lineTo(mouse.x, mouse.y + 12)
    ctx.closePath()
    ctx.stroke();
}

function drawHUD() {
    ctx.fillStyle = "red";
    ctx.fillRect(20, 20, 200, 20);

    ctx.fillStyle = "limegreen";
    ctx.fillRect(20, 20, 200 * (playerHealth / maxPlayerHealth), 20);

    ctx.fillStyle = "white";
    ctx.font = "20px Arial";
    ctx.textAlign = "left";
    ctx.fillText("HP: " + playerHealth, 230, 37);

    ctx.textAlign = "right";
    ctx.font = "25px Arial";

    ctx.fillText("SCORE: " + score, canvas.width - 25, 35);
    ctx.fillText("BEST: " + highscore, canvas.width - 25, 70);

    ctx.textAlign = "left";
}

function startWave() {
    wave++;

    enemiesToSpawn = 3 + (wave - 1) * 2;
    spawnTimer = 0;

    console.log("Wave " + wave + " started!");
}

function spawnEnemy() {
    const fromLeft = Math.random() < 0.5;

    enemies.push({
        x: fromLeft ? -50 : canvas.width,
        y: groundY - 50,
        width: 50,
        height: 50,
        speed: 100 + wave * 10,
        health: 4,
        maxHealth: 4
    });
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height)

    drawGround();

   drawBullets();

   drawParticles();

    for (const goldBar of goldBars) {
        drawGoldbars(goldBar.x, goldBar.y)
    }
    drawPlayer();
    for (const enemy of enemies) {
    drawEnemy(enemy);
}
    drawHUD();
    drawCursor();
    if (playerHealth <= 0) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "red";
    ctx.font = "60px Arial";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);

    ctx.textAlign = "left";

    restartButton.style.display = "block";
}
}

function update(deltaTime) {
    if (playerHealth <= 0) {
    return;
}

    updateParticles(deltaTime);
    directionX = 0;

    if (keys["KeyA"] || keys["ArrowLeft"]) {
        directionX -= 1;
    }

    if (keys["KeyD"] || keys["ArrowRight"]) {
        directionX += 1;
    }

    if (shootCooldown > 0) {
    shootCooldown -= deltaTime;
}

    directionLength = Math.abs(directionX);

    player.x += directionX * player.speed * deltaTime;

    velocityY += gravity * deltaTime;
    player.y += velocityY * deltaTime;

    if (player.y + player.height >= groundY) {
        player.y = groundY - player.height;
        velocityY = 0;
        onGround = true;
    } else {
        onGround = false;
    }

    player.x = Math.max(0, Math.min(player.x, canvas.width - player.width));

    for (let i = goldBars.length - 1; i >= 0; i--) {
    const loot = goldBars[i];

    const touching =
        player.x < loot.x + 45 &&
        player.x + player.width > loot.x &&
        player.y < loot.y + 45 &&
        player.y + player.height > loot.y;

    if (touching) {
    playerHealth = Math.min(maxPlayerHealth, playerHealth + 25);
    goldBars.splice(i, 1);

    setTimeout(() => {
        goldBars.push({
            x: 50 + Math.random() * (canvas.width - 100),
            y: groundY - 45
        });
    }, 10000);
}
}

    if (enemies.length === 0 && enemiesToSpawn === 0) {
        waveBreakTimer -= deltaTime;

        if (waveBreakTimer <= 0) {
            startWave();
        }
    }

    if (enemiesToSpawn > 0) {
        spawnTimer -= deltaTime;

        if (spawnTimer <= 0) {
            spawnEnemy();
            enemiesToSpawn--;

            spawnTimer = 1 + Math.random();
        }
    }

for (const enemy of enemies) {
    if (enemy.x < player.x) {
        enemy.x += enemy.speed * deltaTime;
    } else {
        enemy.x -= enemy.speed * deltaTime;
    }
}



if (damageCooldown > 0) {
    damageCooldown -= deltaTime;
}

for (const enemy of enemies) {
    if (enemy.damageCooldown > 0) {
        enemy.damageCooldown -= deltaTime;
    }

    const touching =
        player.x < enemy.x + enemy.width &&
        player.x + player.width > enemy.x &&
        player.y < enemy.y + enemy.height &&
        player.y + player.height > enemy.y;

    if (touching && (enemy.damageCooldown || 0) <= 0) {
        playerHealth -= 10;
        enemy.damageCooldown = 1;
    }
}

playerHealth = Math.max(0, playerHealth);

for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];

    bullet.x += bullet.vx * deltaTime;
    bullet.y += bullet.vy * deltaTime;

    if (
        bullet.x < 0 || bullet.x > canvas.width ||
        bullet.y < 0 || bullet.y > canvas.height
    ) {
        bullets.splice(i, 1);
        continue;
    }

    for (let j = enemies.length - 1; j >= 0; j--) {
        const enemy = enemies[j];

        if (
            bullet.x >= enemy.x - bullet.radius &&
            bullet.x <= enemy.x + enemy.width + bullet.radius &&
            bullet.y >= enemy.y - bullet.radius &&
            bullet.y <= enemy.y + enemy.height + bullet.radius
        ) {
            enemy.health--;

            bullets.splice(i, 1);

           if (enemy.health <= 0) {
    createBloodParticles(enemy);
    playSound("sounds/goresound.mp3");

    score += 1;

    if (score > highscore) {
        highscore = score;
        localStorage.setItem("highscore", highscore);
    }

    enemies.splice(j, 1);
}

            break;
        }
    }
}

    waveBreakTimer = Math.max(0, waveBreakTimer);
}

function gameLoop(timestamp) {
    const deltaTime = (timestamp - lastTime) / 1000;

    lastTime = timestamp;

    update(deltaTime);
    draw();

    requestAnimationFrame(gameLoop);
}

async function loadResources() {
    [gunImage, bgImage, goldBarImage] = await Promise.all([
        loadImage("images/glock.png"),
        loadImage("images/gameBG.png"),
        loadImage("images/Legendary loot.png")
    ]);
}

function init() {
    player.x = 675;
    player.y = 225;

    mouse.x = 0;
    mouse.y = 0;

    spawnGoldBars();

    score = 0;
    shootCooldown = 0;

    playerHealth = 100;
    maxPlayerHealth = 100;

    lastTime = 0;

    particles = [];
    enemies = [];
    bullets = [];

    wave = 0;
    enemiesToSpawn = 0;
    spawnTimer = 0;
    waveBreakTimer = 2;

    velocityY = 0;
    onGround = false;
}

async function startGame() {
    try {
        await loadResources();
        init();
        requestAnimationFrame(gameLoop);
        console.log("Loaded game resources.")
    } catch (error) {
        console.log("Could not load game resources.", error);
    }
}

startGame();