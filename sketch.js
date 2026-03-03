// I received assistance from AI and the code in the presentations.
let state = "INTRO";
let difficulty = null;

let imgs = {};
let ui = {};
let game;

const BAR_H = 70;

const DIFF_EASY = { x: 230, y: 500, r: 70, label: "EASY" };
const DIFF_MED = { x: 400, y: 500, r: 70, label: "MEDIUM" };
const DIFF_HARD = { x: 570, y: 500, r: 70, label: "HARD" };

function preload() {
  imgs.intro = loadImage("Intro Screen.png");
  imgs.bg = loadImage("Background.png");
  imgs.endSuccess = loadImage("End Screen.png");
  imgs.endFail = loadImage("End Screen2.png");

  imgs.playBtn = loadImage("play button.png");
  imgs.newGameBtn = loadImage("new game button.png");

  imgs.tree = loadImage("Object.png");

  imgs.bird = loadImage("Bird.png");
  imgs.bird2 = loadImage("bird2.png");
  imgs.bird3 = loadImage("bird3.png");
  imgs.earthworm = loadImage("Earthworm.png");
  imgs.cat = loadImage("cat.png");
}

function setup() {
  createCanvas(800, 800);
  imageMode(CENTER);
  frameRate(60);

  ui.playButton = new ImgButton(400, 620, 280, 105, imgs.playBtn);
  ui.newGameButton = new ImgButton(400, 520, 280, 105, imgs.newGameBtn);

  game = new Game();
}

function draw() {
  if (state === "INTRO") drawIntro();
  else if (state === "PLAY") drawPlay();
  else if (state === "END_SUCCESS") drawEnd(true);
  else if (state === "END_FAIL") drawEnd(false);
}

function drawIntro() {
  image(imgs.intro, 400, 400, 800, 800);

  ui.playButton.draw(difficulty ? 255 : 120);
}

function drawPlay() {
  image(imgs.bg, 400, 400, 800, 800);

  const treeX = 400;
  const treeY = 570;
  image(imgs.tree, treeX, treeY, 280, 280);

  game.update(treeX, treeY);
  game.display();

  drawHud();

  if (game.health <= 0) state = "END_FAIL";
  else if (game.timeLeft() <= 0) state = "END_SUCCESS";
}

function drawHud() {
  const hp = int(game.health);
  const t = max(0, int(ceil(game.timeLeft())));

  push();
  noStroke();
  fill(0, 0, 0, 140);
  rect(0, 0, width, BAR_H);
  pop();

  push();
  fill(255);
  textFont("Arial");
  textSize(20);
  textAlign(LEFT, CENTER);

  text("HEALTH:", 20, BAR_H / 2);
  text(hp, 125, BAR_H / 2);

  text("DIFFICULTY:", 260, BAR_H / 2);
  text(difficulty ? difficulty : "-", 420, BAR_H / 2);

  text("TIME:", 610, BAR_H / 2);
  text(t + "s", 690, BAR_H / 2);
  pop();
}

function drawEnd(success) {
  image(success ? imgs.endSuccess : imgs.endFail, 400, 400, 800, 800);
  ui.newGameButton.draw(255);
}

function mousePressed() {
  if (state === "INTRO") {
    if (circleHit(mouseX, mouseY, DIFF_EASY)) difficulty = "EASY";
    if (circleHit(mouseX, mouseY, DIFF_MED)) difficulty = "MEDIUM";
    if (circleHit(mouseX, mouseY, DIFF_HARD)) difficulty = "HARD";

    if (difficulty && ui.playButton.hit(mouseX, mouseY)) {
      game.start(difficulty);
      state = "PLAY";
    }
  } else if (state === "PLAY") {
    game.handleClick(mouseX, mouseY);
  } else {
    if (ui.newGameButton.hit(mouseX, mouseY)) {
      state = "INTRO";
      difficulty = null;
      game = new Game();
    }
  }
}

class Game {
  constructor() {
    this.enemies = [];
    this.health = 5;
    this.duration = 30;
    this.startMs = 0;

    this.spawnCount = 9;
    this.speedMin = 2.0;
    this.speedMax = 3.5;
  }

  start(diff) {
    if (diff === "EASY") {
      this.health = 8;
      this.duration = 30;
      this.spawnCount = 6;
      this.speedMin = 1.7;
      this.speedMax = 2.6;
    } else if (diff === "MEDIUM") {
      this.health = 5;
      this.duration = 30;
      this.spawnCount = 9;
      this.speedMin = 2.0;
      this.speedMax = 3.5;
    } else {
      this.health = 3;
      this.duration = 45;
      this.spawnCount = 12;
      this.speedMin = 2.8;
      this.speedMax = 4.4;
    }

    this.startMs = millis();
    this.enemies = [];
    for (let i = 0; i < this.spawnCount; i++)
      this.enemies.push(this.makeEnemy());
  }

  makeEnemy() {
    let r = random();
    let img = imgs.bird;
    if (r < 0.4) img = imgs.bird;
    else if (r < 0.7) img = imgs.bird2;
    else if (r < 0.88) img = imgs.bird3;
    else if (r < 0.96) img = imgs.earthworm;
    else img = imgs.cat;

    let p = spawnOffscreen();
    return new Enemy(p.x, p.y, img, random(this.speedMin, this.speedMax));
  }

  update(tx, ty) {
    for (let e of this.enemies) {
      e.updateTowards(tx, ty);

      if (e.y < BAR_H + 10) e.y = BAR_H + 10;

      if (e.canHit && dist(e.x, e.y, tx, ty) < 85) {
        this.health--;
        e.canHit = false;
        e.cooldownUntil = millis() + 350;
        e.respawn();
        e.speed = random(this.speedMin, this.speedMax);
      }

      if (!e.canHit && millis() > e.cooldownUntil) e.canHit = true;
    }
  }

  display() {
    for (let e of this.enemies) e.display();
  }

  handleClick(mx, my) {
    for (let e of this.enemies) {
      if (e.hit(mx, my)) {
        e.respawn();
        e.speed = random(this.speedMin, this.speedMax);
        return;
      }
    }
  }

  timeLeft() {
    return this.duration - (millis() - this.startMs) / 1000;
  }
}

class Enemy {
  constructor(x, y, img, speed) {
    this.x = x;
    this.y = y;
    this.img = img;
    this.speed = speed;
    this.r = 32;
    this.canHit = true;
    this.cooldownUntil = 0;
  }

  updateTowards(tx, ty) {
    let dx = tx - this.x;
    let dy = ty - this.y;
    let m = sqrt(dx * dx + dy * dy) || 1;
    dx /= m;
    dy /= m;

    this.x += dx * this.speed + sin(frameCount * 0.06 + this.y * 0.01) * 0.7;
    this.y += dy * this.speed + cos(frameCount * 0.06 + this.x * 0.01) * 0.4;
  }

  display() {
    image(this.img, this.x, this.y, 64, 64);
  }

  hit(mx, my) {
    return dist(mx, my, this.x, this.y) < this.r;
  }

  respawn() {
    let p = spawnOffscreen();
    this.x = p.x;
    this.y = p.y;
  }
}

class ImgButton {
  constructor(x, y, w, h, img) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.img = img;
  }
  draw(alpha = 255) {
    push();
    tint(255, alpha);
    image(this.img, this.x, this.y, this.w, this.h);
    pop();
  }
  hit(mx, my) {
    return (
      mx > this.x - this.w / 2 &&
      mx < this.x + this.w / 2 &&
      my > this.y - this.h / 2 &&
      my < this.y + this.h / 2
    );
  }
}

function spawnOffscreen() {
  let side = floor(random(4));
  if (side === 0) return { x: random(800), y: -60 };
  if (side === 1) return { x: 860, y: random(800) };
  if (side === 2) return { x: random(800), y: 860 };
  return { x: -60, y: random(800) };
}
function circleHit(mx, my, c) {
  return dist(mx, my, c.x, c.y) < c.r;
}
