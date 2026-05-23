let customLevelSeed = 1;
const levels = [
  {
    title: "粉色铃铛",
    image: "assets/patterns/level-02-bells.jpg",
    cols: 24,
    rows: 18,
    colors: 5,
    crop: { x: 0.22, y: 0.25, w: 0.56, h: 0.46 },
    reason: "主体最小，颜色少，适合热身"
  },
  {
    title: "睡衣小鸭",
    image: "assets/patterns/level-01-sleepy-duck.jpg",
    cols: 28,
    rows: 28,
    colors: 7,
    crop: { x: 0.14, y: 0.08, w: 0.72, h: 0.84 },
    reason: "轮廓清楚，细节适中"
  },
  {
    title: "数字小人",
    image: "assets/patterns/level-03-chart-character.jpg",
    cols: 28,
    rows: 31,
    colors: 7,
    crop: { x: 0.03, y: 0.04, w: 0.92, h: 0.86 },
    reason: "28 列网格，颜色区块明确"
  },
  {
    title: "贝壳小鸭",
    image: "assets/patterns/level-04-shell.jpg",
    cols: 32,
    rows: 26,
    colors: 8,
    crop: { x: 0.06, y: 0.13, w: 0.88, h: 0.76 },
    reason: "形状更宽，边缘细节更多"
  },
  {
    title: "粉色气球",
    image: "assets/patterns/level-06-chart-balloon.jpg",
    cols: 27,
    rows: 50,
    colors: 8,
    crop: { x: 0.04, y: 0.02, w: 0.93, h: 0.91 },
    reason: "高度增加，需要保持纵向节奏"
  },
  {
    title: "魔法棒",
    image: "assets/patterns/level-05-chart-wand.jpg",
    cols: 52,
    rows: 52,
    colors: 6,
    crop: { x: 0.02, y: 0.02, w: 0.95, h: 0.84 },
    reason: "52x52 大网格，但颜色较少"
  },
  {
    title: "蝴蝶结小兔",
    image: "assets/patterns/level-08-bow-dog.jpg",
    cols: 38,
    rows: 40,
    colors: 8,
    crop: { x: 0.06, y: 0.05, w: 0.89, h: 0.86 },
    reason: "多个分离部件，白色区域较多"
  },
  {
    title: "爱心礼盒",
    image: "assets/patterns/level-09-heart-box.jpg",
    cols: 50,
    rows: 50,
    colors: 9,
    crop: { x: 0.04, y: 0.03, w: 0.92, h: 0.88 },
    reason: "大尺寸、浅色多，容易混色"
  },
  {
    title: "红结小狗",
    image: "assets/patterns/level-07-bow-bunny.jpg",
    cols: 41,
    rows: 43,
    colors: 7,
    crop: { x: 0.04, y: 0.04, w: 0.91, h: 0.86 },
    reason: "左右两侧对称但细节密集"
  },
  {
    title: "草莓兔",
    image: "assets/patterns/level-10-strawberry-bunny.jpg",
    cols: 48,
    rows: 49,
    colors: 14,
    crop: { x: 0.04, y: 0.02, w: 0.93, h: 0.88 },
    reason: "颜色最多，叶子和渐变细节最复杂"
  }
].map((level, index) => ({
  ...level,
  id: index + 1,
  completeKey: `bead-level-${index + 1}-complete`
}));

const els = {
  homeScreen: document.querySelector("#homeScreen"),
  gameLayout: document.querySelector("#gameLayout"),
  homeBtn: document.querySelector("#homeBtn"),
  homeLevelGrid: document.querySelector("#homeLevelGrid"),
  levelList: document.querySelector("#levelList"),
  progressText: document.querySelector("#progressText"),
  levelKicker: document.querySelector("#levelKicker"),
  levelTitle: document.querySelector("#levelTitle"),
  levelMeta: document.querySelector("#levelMeta"),
  remainingText: document.querySelector("#remainingText"),
  completionPill: document.querySelector("#completionPill"),
  viewOriginal: document.querySelector("#viewOriginalBtn"),
  board: document.querySelector("#beadBoard"),
  boardCard: document.querySelector(".board-card"),
  ghostLayer: document.querySelector("#ghostLayer"),
  targetImage: document.querySelector("#targetImage"),
  targetFrame: document.querySelector("#targetFrame"),
  palette: document.querySelector("#palette"),
  ghostToggle: document.querySelector("#ghostToggle"),
  mistakeToggle: document.querySelector("#mistakeToggle"),
  emptyHintToggle: document.querySelector("#emptyHintToggle"),
  togglePreview: document.querySelector("#togglePreviewBtn"),
  clear: document.querySelector("#clearBtn"),
  resetProgress: document.querySelector("#resetProgressBtn"),
  completionModal: document.querySelector("#completionModal"),
  completionTitle: document.querySelector("#completionTitle"),
  completionCopy: document.querySelector("#completionCopy"),
  completionImage: document.querySelector("#completionImage"),
  closeCompletion: document.querySelector("#closeCompletionBtn"),
  reviewLevel: document.querySelector("#reviewLevelBtn"),
  nextLevel: document.querySelector("#nextLevelBtn"),
  customImageInput: document.querySelector("#customImageInput"),
  customImageName: document.querySelector("#customImageName"),
  customGridSize: document.querySelector("#customGridSize"),
  customColorCount: document.querySelector("#customColorCount"),
  createCustomLevel: document.querySelector("#createCustomLevelBtn"),
  fireworksCanvas: document.querySelector("#fireworksCanvas"),
  toast: document.querySelector("#toast")
};

const workCanvas = document.createElement("canvas");
const workCtx = workCanvas.getContext("2d", { willReadFrequently: true });

const state = {
  current: 0,
  selected: null,
  target: [],
  placed: [],
  palette: [],
  dragging: false,
  pointerId: null,
  pointerPoint: null,
  longPressTimer: null,
  levelSolved: false,
  customImageData: null,
  fireworksFrame: null,
  fireworksParticles: [],
  completed: new Set()
};

function loadCompleted() {
  levels.forEach((level) => {
    if (level.completeKey && localStorage.getItem(level.completeKey) === "1") {
      state.completed.add(level.id);
    }
  });
}

function unlockedCount() {
  let count = 1;
  levels.forEach((level) => {
    if (!level.custom && state.completed.has(level.id) && level.id < 10) {
      count = Math.max(count, level.id + 1);
    }
  });
  return count;
}

function isUnlocked(index) {
  return levels[index]?.custom || index < unlockedCount();
}

function levelLabel(level) {
  return level.custom ? "自定义" : `第 ${level.id} 关`;
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove("show"), 1800);
}

function showCompletionModal(level, options = {}) {
  const isFinal = !level.custom && level.id === 10;
  els.completionTitle.textContent = options.title || `${levelLabel(level)}完成`;
  els.completionCopy.textContent = options.copy || (isFinal ? "全部关卡完成，看看最后的原图。" : "原图动态展示中，准备进入下一关。");
  els.completionImage.src = level.image;
  els.completionImage.alt = `${level.title} 原图`;
  els.nextLevel.textContent = level.custom || isFinal ? "完成全部" : `进入第 ${level.id + 1} 关`;
  els.nextLevel.dataset.action = options.nextAction || "next";
  els.completionModal.classList.add("show");
  els.completionModal.setAttribute("aria-hidden", "false");
  if (options.fireworks !== false) {
    startFireworks();
  }
}

function closeCompletionModal() {
  els.completionModal.classList.remove("show");
  els.completionModal.setAttribute("aria-hidden", "true");
  stopFireworks();
}

function resizeFireworksCanvas() {
  const rect = els.fireworksCanvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  els.fireworksCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
  els.fireworksCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
  const ctx = els.fireworksCanvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width: rect.width, height: rect.height };
}

function addFireworkBurst(width, height) {
  const colors = ["#f36b42", "#64c7d0", "#fff2a5", "#ffd7e6", "#5d8b73"];
  const x = width * (0.2 + Math.random() * 0.6);
  const y = height * (0.16 + Math.random() * 0.34);
  for (let i = 0; i < 28; i += 1) {
    const angle = (Math.PI * 2 * i) / 28;
    const speed = 1.2 + Math.random() * 3.2;
    state.fireworksParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 42 + Math.random() * 20,
      age: 0,
      size: 2 + Math.random() * 2.4,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }
}

function startFireworks() {
  stopFireworks();
  const canvasState = resizeFireworksCanvas();
  state.fireworksParticles = [];
  addFireworkBurst(canvasState.width, canvasState.height);
  addFireworkBurst(canvasState.width, canvasState.height);
  let burstTick = 0;

  function frame() {
    const { ctx, width, height } = canvasState;
    ctx.clearRect(0, 0, width, height);
    burstTick += 1;
    if (burstTick % 26 === 0) addFireworkBurst(width, height);

    state.fireworksParticles = state.fireworksParticles.filter((particle) => {
      particle.age += 1;
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += 0.045;
      const opacity = Math.max(0, 1 - particle.age / particle.life);
      ctx.globalAlpha = opacity;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
      return particle.age < particle.life;
    });

    ctx.globalAlpha = 1;
    state.fireworksFrame = requestAnimationFrame(frame);
  }

  state.fireworksFrame = requestAnimationFrame(frame);
}

function stopFireworks() {
  if (state.fireworksFrame) {
    cancelAnimationFrame(state.fireworksFrame);
    state.fireworksFrame = null;
  }
  state.fireworksParticles = [];
  const ctx = els.fireworksCanvas?.getContext("2d");
  if (ctx) ctx.clearRect(0, 0, els.fireworksCanvas.width, els.fireworksCanvas.height);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function toHex(color) {
  return `#${color.map((value) => clamp(value, 0, 255).toString(16).padStart(2, "0")).join("")}`;
}

function colorDistance(a, b) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

function colorKey(color) {
  return color.join(",");
}

function quantize(value) {
  return Math.round(value / 28) * 28;
}

function isBackground(r, g, b, a) {
  const isNearWhite = r > 232 && g > 232 && b > 232;
  const isGridGray = Math.abs(r - g) < 8 && Math.abs(g - b) < 8 && r > 185;
  return a < 20 || isNearWhite || isGridGray;
}

function choosePalette(pixels, maxColors) {
  const buckets = new Map();
  pixels.forEach((pixel) => {
    if (!pixel) return;
    const key = [quantize(pixel[0]), quantize(pixel[1]), quantize(pixel[2])].join(",");
    buckets.set(key, (buckets.get(key) || 0) + 1);
  });

  return [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxColors)
    .map(([key]) => key.split(",").map(Number));
}

function nearestColor(pixel, palette) {
  let best = palette[0];
  let bestDistance = Infinity;
  palette.forEach((color) => {
    const distance = colorDistance(pixel, color);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = color;
    }
  });
  return best;
}

function buildTargetFromImage(image, level) {
  const { cols, rows, crop } = level;
  workCanvas.width = cols;
  workCanvas.height = rows;
  workCtx.clearRect(0, 0, cols, rows);
  workCtx.drawImage(
    image,
    image.naturalWidth * crop.x,
    image.naturalHeight * crop.y,
    image.naturalWidth * crop.w,
    image.naturalHeight * crop.h,
    0,
    0,
    cols,
    rows
  );

  const data = workCtx.getImageData(0, 0, cols, rows).data;
  const raw = [];

  for (let index = 0; index < cols * rows; index += 1) {
    const offset = index * 4;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const a = data[offset + 3];
    raw[index] = isBackground(r, g, b, a) ? null : [r, g, b];
  }

  const palette = choosePalette(raw, level.colors);
  const target = raw.map((pixel) => (pixel ? colorKey(nearestColor(pixel, palette)) : null));
  return { target, palette };
}

function targetPreviewUrl(level, target) {
  const scale = 18;
  workCanvas.width = level.cols * scale;
  workCanvas.height = level.rows * scale;
  workCtx.clearRect(0, 0, workCanvas.width, workCanvas.height);
  workCtx.fillStyle = "#fffdf8";
  workCtx.fillRect(0, 0, workCanvas.width, workCanvas.height);

  target.forEach((key, index) => {
    if (!key) return;
    const color = key.split(",").map(Number);
    const x = (index % level.cols) * scale;
    const y = Math.floor(index / level.cols) * scale;

    workCtx.fillStyle = toHex(color);
    workCtx.fillRect(x, y, scale, scale);
    workCtx.fillStyle = "rgba(255, 255, 255, 0.16)";
    workCtx.fillRect(x, y, scale, Math.max(2, scale * 0.18));
  });

  workCtx.strokeStyle = "rgba(43, 33, 28, 0.1)";
  workCtx.lineWidth = 1;
  for (let x = 0; x <= level.cols; x += 1) {
    workCtx.beginPath();
    workCtx.moveTo(x * scale + 0.5, 0);
    workCtx.lineTo(x * scale + 0.5, workCanvas.height);
    workCtx.stroke();
  }
  for (let y = 0; y <= level.rows; y += 1) {
    workCtx.beginPath();
    workCtx.moveTo(0, y * scale + 0.5);
    workCtx.lineTo(workCanvas.width, y * scale + 0.5);
    workCtx.stroke();
  }

  return workCanvas.toDataURL("image/png");
}

function croppedImageUrl(image, level) {
  const { crop, cols, rows } = level;
  workCanvas.width = cols * 8;
  workCanvas.height = rows * 8;
  workCtx.clearRect(0, 0, workCanvas.width, workCanvas.height);
  workCtx.drawImage(
    image,
    image.naturalWidth * crop.x,
    image.naturalHeight * crop.y,
    image.naturalWidth * crop.w,
    image.naturalHeight * crop.h,
    0,
    0,
    workCanvas.width,
    workCanvas.height
  );
  return workCanvas.toDataURL("image/jpeg", 0.88);
}

function renderLevels() {
  els.levelList.innerHTML = "";
  levels.forEach((level, index) => {
    const button = document.createElement("button");
    button.className = `level-btn${index === state.current ? " active" : ""}${isUnlocked(index) ? "" : " locked"}`;
    button.type = "button";
    button.disabled = !isUnlocked(index);

    const thumb = document.createElement("img");
    thumb.className = "level-thumb";
    thumb.src = level.image;
    thumb.alt = "";

    const text = document.createElement("span");
    text.innerHTML = `<span class="level-name">${levelLabel(level)} · ${level.title}</span><span class="level-detail">${level.cols}x${level.rows} · ${level.reason}</span>`;

    const status = document.createElement("span");
    status.className = "level-state";
    status.textContent = state.completed.has(level.id) ? "完成" : isUnlocked(index) ? "可玩" : "锁定";

    button.append(thumb, text, status);
    button.addEventListener("click", () => selectLevel(index));
    els.levelList.append(button);
  });

  els.progressText.textContent = `${unlockedCount()} / 10`;
  renderHomeLevels();
}

function renderHomeLevels() {
  els.homeLevelGrid.innerHTML = "";
  levels.forEach((level, index) => {
    const card = document.createElement("article");
    card.className = `home-level-card${isUnlocked(index) ? "" : " locked"}`;

    const image = document.createElement("img");
    image.src = level.image;
    image.alt = "";

    const body = document.createElement("div");
    body.className = "home-level-body";

    const title = document.createElement("strong");
    title.textContent = `${levelLabel(level)} · ${level.title}`;

    const detail = document.createElement("span");
    detail.textContent = `${level.cols}x${level.rows} · ${level.colors} 色`;

    const actions = document.createElement("div");
    actions.className = "home-level-actions";

    const start = document.createElement("button");
    start.className = "primary-action";
    start.type = "button";
    start.textContent = isUnlocked(index) ? "开始" : "锁定";
    start.disabled = !isUnlocked(index);
    start.addEventListener("click", () => {
      selectLevel(index);
      showGame();
    });

    const view = document.createElement("button");
    view.className = `secondary-btn compact${state.completed.has(level.id) ? "" : " hidden"}`;
    view.type = "button";
    view.textContent = "原图";
    view.addEventListener("click", () => showOriginal(level));

    actions.append(start, view);
    if (level.custom) {
      const remove = document.createElement("button");
      remove.className = "secondary-btn compact danger-btn";
      remove.type = "button";
      remove.textContent = "删除";
      remove.addEventListener("click", () => deleteCustomLevel(index));
      actions.append(remove);
    }
    body.append(title, detail, actions);
    card.append(image, body);
    els.homeLevelGrid.append(card);
  });
}

function deleteCustomLevel(index) {
  const level = levels[index];
  if (!level?.custom) return;
  if (!window.confirm(`删除“${level.title}”这个自定义关卡吗？`)) return;

  levels.splice(index, 1);
  state.completed.delete(level.id);

  if (state.current === index) {
    state.current = 0;
    showHome();
    selectLevel(0);
  } else if (state.current > index) {
    state.current -= 1;
  }

  renderLevels();
  showToast("自定义关卡已删除");
}

function showHome() {
  els.homeScreen.classList.remove("hidden");
  els.gameLayout.classList.add("hidden");
  renderHomeLevels();
}

function showGame() {
  els.homeScreen.classList.add("hidden");
  els.gameLayout.classList.remove("hidden");
}

function showOriginal(level) {
  showCompletionModal(level, {
    fireworks: false,
    title: `${levelLabel(level)}原图`,
    copy: "这里可以随时查看这一关完成后的原图。",
    nextAction: "close"
  });
  els.nextLevel.textContent = "关闭";
}

function renderPalette() {
  els.palette.innerHTML = "";
  state.palette.forEach((color, index) => {
    const key = colorKey(color);
    const button = document.createElement("button");
    button.className = `palette-btn${key === state.selected ? " active" : ""}`;
    button.type = "button";
    button.style.setProperty("--swatch", toHex(color));
    button.innerHTML = `<span>${index + 1}</span>`;
    button.addEventListener("click", () => {
      state.selected = key;
      renderPalette();
    });
    els.palette.append(button);
  });
}

function cellMatches(index) {
  return state.target[index] === state.placed[index];
}

function cellLocked(index) {
  return Boolean(state.target[index] && state.placed[index] && cellMatches(index));
}

function updateCell(cell, index) {
  const target = state.target[index];
  const placed = state.placed[index];
  cell.classList.toggle("required", Boolean(target));
  cell.classList.toggle("filled", Boolean(placed));
  cell.classList.toggle("locked", cellLocked(index));
  cell.classList.toggle("wrong", Boolean(placed && target && !cellMatches(index) && els.mistakeToggle.checked));
  cell.style.setProperty("--bead-color", placed ? toHex(placed.split(",").map(Number)) : target ? toHex(target.split(",").map(Number)) : "transparent");
}

function renderBoard() {
  const level = levels[state.current];
  els.board.innerHTML = "";
  els.boardCard.style.setProperty("--cols", level.cols);
  els.boardCard.style.setProperty("--rows", level.rows);

  state.target.forEach((target, index) => {
    const cell = document.createElement("button");
    cell.className = "cell";
    cell.type = "button";
    cell.dataset.index = index;
    cell.disabled = !target;
    cell.setAttribute("aria-label", target ? `第 ${Math.floor(index / level.cols) + 1} 行，第 ${(index % level.cols) + 1} 列` : "空白格");
    updateCell(cell, index);
    els.board.append(cell);
  });
}

function updateAllCells() {
  els.board.querySelectorAll(".cell").forEach((cell) => {
    updateCell(cell, Number(cell.dataset.index));
  });
  updateRemainingText();
}

function updateRemainingText() {
  const remaining = state.target.reduce((count, target, index) => {
    if (!target) return count;
    return target === state.placed[index] ? count : count + 1;
  }, 0);
  els.remainingText.textContent = remaining > 0 ? `剩余 ${remaining} 格` : "已全部完成";
}

function checkCompletion() {
  const complete = state.target.every((target, index) => !target || target === state.placed[index]);
  if (!complete) return;
  if (state.levelSolved) return;

  const level = levels[state.current];
  state.levelSolved = true;
  state.completed.add(level.id);
  if (level.completeKey) {
    localStorage.setItem(level.completeKey, "1");
  }
  els.completionPill.textContent = "已完成";
  els.completionPill.classList.add("done");
  els.viewOriginal.classList.remove("hidden");
  renderLevels();
  showCompletionModal(level);
  showToast(level.id === levels.length ? "全部完成，太稳了" : `第 ${level.id + 1} 关已解锁`);
}

function placeAt(index) {
  if (!state.selected || !state.target[index]) return;
  if (cellLocked(index)) return;
  state.placed[index] = state.selected;
  const cell = els.board.querySelector(`[data-index="${index}"]`);
  if (cell) updateCell(cell, index);
  updateRemainingText();
  checkCompletion();
}

function handleBoardPointer(event) {
  const cell = event.target.closest(".cell");
  if (!cell || cell.disabled) return;
  event.preventDefault();
  placeAt(Number(cell.dataset.index));
}

function handleBoardPoint(clientX, clientY) {
  const target = document.elementFromPoint(clientX, clientY);
  const cell = target?.closest?.(".cell");
  if (!cell || cell.disabled || !els.board.contains(cell)) return;
  placeAt(Number(cell.dataset.index));
}

function cancelLongPress() {
  clearTimeout(state.longPressTimer);
  state.longPressTimer = null;
}

function stopContinuousFill() {
  cancelLongPress();
  state.dragging = false;
  state.pointerId = null;
  state.pointerPoint = null;
  els.board.classList.remove("continuous-fill");
}

function selectLevel(index) {
  if (!isUnlocked(index)) {
    showToast("先完成前面的关卡");
    return;
  }

  const level = levels[index];
  state.current = index;
  state.selected = null;
  state.placed = Array(level.cols * level.rows).fill(null);
  state.levelSolved = false;

  els.levelKicker.textContent = levelLabel(level);
  els.levelTitle.textContent = level.title;
  els.levelMeta.textContent = `${level.cols}x${level.rows} · ${level.colors} 色 · ${level.reason}`;
  els.remainingText.textContent = "正在生成目标格";
  els.completionPill.textContent = state.completed.has(level.id) ? "已完成" : "未完成";
  els.completionPill.classList.toggle("done", state.completed.has(level.id));
  els.viewOriginal.classList.toggle("hidden", !state.completed.has(level.id));

  const image = new Image();
  image.onload = () => {
    const built = buildTargetFromImage(image, level);
    state.target = built.target;
    state.palette = built.palette;
    state.selected = colorKey(state.palette[0]);
    els.targetImage.src = targetPreviewUrl(level, state.target);
    els.ghostLayer.src = croppedImageUrl(image, level);
    renderLevels();
    renderPalette();
    renderBoard();
    syncControls();
  };
  image.src = level.image;
}

function syncControls() {
  els.boardCard.classList.toggle("show-ghost", els.ghostToggle.checked);
  els.board.classList.toggle("show-empty-hints", els.emptyHintToggle.checked);
  updateAllCells();
}

els.board.addEventListener("pointerdown", (event) => {
  state.pointerId = event.pointerId;
  state.pointerPoint = { x: event.clientX, y: event.clientY };
  els.board.setPointerCapture?.(event.pointerId);
  handleBoardPointer(event);

  if (event.pointerType === "mouse") {
    state.dragging = true;
    els.board.classList.add("continuous-fill");
    return;
  }

  cancelLongPress();
  state.longPressTimer = setTimeout(() => {
    if (state.pointerId !== event.pointerId) return;
    state.dragging = true;
    els.board.classList.add("continuous-fill");
    handleBoardPoint(state.pointerPoint?.x ?? event.clientX, state.pointerPoint?.y ?? event.clientY);
  }, 320);
});

els.board.addEventListener("pointerover", (event) => {
  if (state.dragging) handleBoardPointer(event);
});

els.board.addEventListener("pointermove", (event) => {
  if (state.pointerId !== event.pointerId) return;
  state.pointerPoint = { x: event.clientX, y: event.clientY };
  if (!state.dragging) return;
  event.preventDefault();
  handleBoardPoint(event.clientX, event.clientY);
});

window.addEventListener("pointerup", () => {
  stopContinuousFill();
});

window.addEventListener("pointercancel", stopContinuousFill);

els.ghostToggle.addEventListener("change", syncControls);
els.mistakeToggle.addEventListener("change", updateAllCells);
els.emptyHintToggle.addEventListener("change", syncControls);

els.togglePreview.addEventListener("click", () => {
  const hidden = els.targetFrame.classList.toggle("hidden");
  els.togglePreview.setAttribute("aria-pressed", String(!hidden));
});

els.clear.addEventListener("click", () => {
  if (!confirm("清空当前关卡的已放置珠子？")) return;
  state.placed = state.placed.map((placed, index) => (cellLocked(index) ? placed : null));
  state.levelSolved = false;
  updateAllCells();
});

els.resetProgress.addEventListener("click", () => {
  if (!confirm("重置所有关卡进度？")) return;
  levels.forEach((level) => localStorage.removeItem(level.completeKey));
  state.completed.clear();
  selectLevel(0);
  showToast("进度已重置");
});

els.closeCompletion.addEventListener("click", closeCompletionModal);
els.reviewLevel.addEventListener("click", closeCompletionModal);
els.completionModal.addEventListener("click", (event) => {
  if (event.target === els.completionModal || event.target.classList.contains("completion-backdrop")) {
    closeCompletionModal();
  }
});

els.nextLevel.addEventListener("click", () => {
  if (els.nextLevel.dataset.action === "close") {
    closeCompletionModal();
    return;
  }
  const level = levels[state.current];
  const nextIndex = state.current + 1;
  closeCompletionModal();
  if (!level.custom && level.id < 10 && nextIndex < levels.length) {
    selectLevel(nextIndex);
    showGame();
  }
});

els.homeBtn.addEventListener("click", showHome);
els.viewOriginal.addEventListener("click", () => showOriginal(levels[state.current]));

els.customImageInput.addEventListener("change", () => {
  const file = els.customImageInput.files?.[0];
  if (!file) return;
  els.customImageName.textContent = file.name;
  const reader = new FileReader();
  reader.onload = () => {
    state.customImageData = {
      name: file.name.replace(/\.[^.]+$/, ""),
      src: reader.result
    };
    showToast("图片已读取，可以生成关卡");
  };
  reader.readAsDataURL(file);
});

els.createCustomLevel.addEventListener("click", () => {
  if (!state.customImageData) {
    showToast("先选择一张图片");
    return;
  }

  const size = Number(els.customGridSize.value);
  const colors = Number(els.customColorCount.value);
  const level = {
    id: `custom-${customLevelSeed}`,
    title: state.customImageData.name || `自定义 ${customLevelSeed}`,
    image: state.customImageData.src,
    cols: size,
    rows: size,
    colors,
    crop: { x: 0, y: 0, w: 1, h: 1 },
    reason: "你上传的自定义图片",
    custom: true,
    completeKey: null
  };
  customLevelSeed += 1;
  levels.push(level);
  renderLevels();
  selectLevel(levels.length - 1);
  showGame();
  showToast("自定义关卡已生成");
});

loadCompleted();
selectLevel(0);
showHome();
