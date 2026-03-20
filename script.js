const menuScreen = document.getElementById("menuScreen");
const gameScreen = document.getElementById("gameScreen");
const startButton = document.getElementById("startButton");
const exitButton = document.getElementById("exitButton");
const restartButton = document.getElementById("restartButton");
const menuMessageElement = document.getElementById("menuMessage");
const scoreElement = document.getElementById("score");
const messageElement = document.getElementById("message");
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// 记录按键状态，让挡板在按住方向键时持续移动。
const keys = {
  ArrowLeft: false,
  ArrowRight: false
};

// 挡板对象：控制玩家可以接球的板子。
const paddle = {
  width: 120,
  height: 16,
  x: 0,
  y: canvas.height - 40,
  speed: 7
};

// 小球对象：保存位置、大小和移动方向。
const ball = {
  x: 0,
  y: 0,
  radius: 10,
  dx: 4,
  dy: -4
};

// 砖块配置：这里做成两层，让画面更饱满一点。
const brickConfig = {
  rowCount: 2,
  columnCount: 8,
  width: 80,
  height: 24,
  padding: 12,
  offsetTop: 50
};

const bricks = createBricks();
let score = 0;
let gameOver = false;
let gameStarted = false;
let animationFrameId = null;

window.addEventListener("keydown", (event) => {
  if (event.key in keys) {
    keys[event.key] = true;
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key in keys) {
    keys[event.key] = false;
  }
});

startButton.addEventListener("click", () => {
  menuMessageElement.textContent = "";
  showGameScreen();
  resetGame();
});

restartButton.addEventListener("click", () => {
  resetGame();
});

exitButton.addEventListener("click", () => {
  // 浏览器通常不允许脚本关闭普通标签页，所以先尝试关闭，失败时退回欢迎界面。
  window.close();

  if (!window.closed) {
    showMenuScreen();
    stopGameLoop();
    menuMessageElement.textContent = "当前浏览器不允许直接关闭页面，已返回欢迎界面。";
  }
});

function createBricks() {
  const totalWidth =
    brickConfig.columnCount * brickConfig.width +
    (brickConfig.columnCount - 1) * brickConfig.padding;
  const offsetLeft = (canvas.width - totalWidth) / 2;
  const brickList = [];

  for (let row = 0; row < brickConfig.rowCount; row += 1) {
    for (let column = 0; column < brickConfig.columnCount; column += 1) {
      brickList.push({
        x: offsetLeft + column * (brickConfig.width + brickConfig.padding),
        y: brickConfig.offsetTop + row * (brickConfig.height + brickConfig.padding),
        width: brickConfig.width,
        height: brickConfig.height,
        visible: true,
        color: row === 0 ? "#f472b6" : "#fbbf24"
      });
    }
  }

  return brickList;
}

function updateScore() {
  // 把最新分数同步到页面文字中，实现实时显示。
  scoreElement.textContent = score;
}

function showMenuScreen() {
  menuScreen.classList.remove("hidden");
  gameScreen.classList.add("hidden");
}

function showGameScreen() {
  menuScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
}

function stopGameLoop() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

function finishGame(message) {
  // 标记游戏结束，并把结果文字和最终分数显示到页面上。
  gameOver = true;
  messageElement.textContent = `${message}，最终分数：${score}`;
  stopGameLoop();
}

function endGame() {
  finishGame("游戏结束");
}

function winGame() {
  finishGame("胜利");
}

function resetBall() {
  ball.x = canvas.width / 2;
  ball.y = canvas.height / 2;
  ball.dx = 4;
  ball.dy = -4;
}

function resetPaddle() {
  paddle.x = canvas.width / 2 - paddle.width / 2;
}

function resetBricks() {
  const newBricks = createBricks();
  bricks.length = 0;
  bricks.push(...newBricks);
}

function resetGame() {
  // 重新把所有运行中的数据恢复成初始值，然后重新启动循环。
  stopGameLoop();
  score = 0;
  gameOver = false;
  gameStarted = true;
  messageElement.textContent = "";
  keys.ArrowLeft = false;
  keys.ArrowRight = false;

  resetPaddle();
  resetBall();
  resetBricks();
  updateScore();
  draw();
  startGameLoop();
}

function updatePaddle() {
  // 根据按键更新挡板位置。
  if (keys.ArrowLeft) {
    paddle.x -= paddle.speed;
  }

  if (keys.ArrowRight) {
    paddle.x += paddle.speed;
  }

  // 限制挡板不能跑出画布。
  if (paddle.x < 0) {
    paddle.x = 0;
  }

  if (paddle.x + paddle.width > canvas.width) {
    paddle.x = canvas.width - paddle.width;
  }
}

function handleWallCollision() {
  // 小球碰到左右墙时，左右方向反转。
  if (ball.x - ball.radius <= 0 || ball.x + ball.radius >= canvas.width) {
    ball.dx *= -1;
  }

  // 小球碰到上墙时，上下方向反转。
  if (ball.y - ball.radius <= 0) {
    ball.dy *= -1;
  }
}

function handlePaddleCollision() {
  const ballBottom = ball.y + ball.radius;
  const ballTop = ball.y - ball.radius;
  const paddleLeft = paddle.x;
  const paddleRight = paddle.x + paddle.width;
  const paddleBottom = paddle.y + paddle.height;

  // 同时满足高度范围和左右范围，就说明小球碰到挡板了。
  const hitPaddle =
    ballBottom >= paddle.y &&
    ballTop <= paddleBottom &&
    ball.x >= paddleLeft &&
    ball.x <= paddleRight &&
    ball.dy > 0;

  if (hitPaddle) {
    ball.dy *= -1;
    ball.y = paddle.y - ball.radius;
  }
}

function handleBrickCollision() {
  for (const brick of bricks) {
    if (!brick.visible) {
      continue;
    }

    const ballRight = ball.x + ball.radius;
    const ballLeft = ball.x - ball.radius;
    const ballBottom = ball.y + ball.radius;
    const ballTop = ball.y - ball.radius;
    const brickRight = brick.x + brick.width;
    const brickBottom = brick.y + brick.height;

    // 判断小球的外接方块是否和砖块的方块区域发生重叠。
    const hitBrick =
      ballRight >= brick.x &&
      ballLeft <= brickRight &&
      ballBottom >= brick.y &&
      ballTop <= brickBottom;

    if (hitBrick) {
      brick.visible = false;
      score += 1;
      updateScore();
      ball.dy *= -1;

      // 把球轻微移出砖块，避免下一帧重复判定。
      if (ball.dy > 0) {
        ball.y = brickBottom + ball.radius;
      } else {
        ball.y = brick.y - ball.radius;
      }

      if (bricks.every((item) => !item.visible)) {
        winGame();
      }

      break;
    }
  }
}

function checkGameOver() {
  // 如果球已经完全掉到挡板下面，就判定失败。
  if (ball.y - ball.radius > paddle.y + paddle.height) {
    endGame();
  }
}

function updateBall() {
  // 先移动小球，再检查它有没有撞到其他物体。
  ball.x += ball.dx;
  ball.y += ball.dy;

  handleWallCollision();
  handlePaddleCollision();
  handleBrickCollision();
  checkGameOver();
}

function drawPaddle() {
  ctx.fillStyle = "#67e8f9";
  ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
}

function drawBall() {
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = "#fef08a";
  ctx.fill();
  ctx.closePath();
}

function drawBricks() {
  for (const brick of bricks) {
    if (!brick.visible) {
      continue;
    }

    ctx.fillStyle = brick.color;
    ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
  }
}

function draw() {
  // 每一帧都先清空，再重新绘制当前最新画面。
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBricks();
  drawPaddle();
  drawBall();
}

function gameLoop() {
  if (!gameStarted || gameOver) {
    animationFrameId = null;
    return;
  }

  // 游戏主循环：更新数据，然后把新画面画出来。
  updatePaddle();
  updateBall();
  draw();

  if (!gameOver) {
    animationFrameId = requestAnimationFrame(gameLoop);
  } else {
    animationFrameId = null;
  }
}

function startGameLoop() {
  if (animationFrameId === null && gameStarted && !gameOver) {
    animationFrameId = requestAnimationFrame(gameLoop);
  }
}

showMenuScreen();
