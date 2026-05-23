const baseLevels = [
  ["粉色铃铛", "/assets/patterns/level-02-bells.jpg", 24, 18, 5, { x: 0.22, y: 0.25, w: 0.56, h: 0.46 }, "主体最小，颜色少"],
  ["睡衣小鸭", "/assets/patterns/level-01-sleepy-duck.jpg", 28, 28, 7, { x: 0.14, y: 0.08, w: 0.72, h: 0.84 }, "轮廓清楚，细节适中"],
  ["数字小人", "/assets/patterns/level-03-chart-character.jpg", 28, 31, 7, { x: 0.03, y: 0.04, w: 0.92, h: 0.86 }, "颜色区块明确"],
  ["贝壳小鸭", "/assets/patterns/level-04-shell.jpg", 32, 26, 8, { x: 0.06, y: 0.13, w: 0.88, h: 0.76 }, "边缘细节更多"],
  ["粉色气球", "/assets/patterns/level-06-chart-balloon.jpg", 27, 50, 8, { x: 0.04, y: 0.02, w: 0.93, h: 0.91 }, "纵向更长"],
  ["魔法棒", "/assets/patterns/level-05-chart-wand.jpg", 52, 52, 6, { x: 0.02, y: 0.02, w: 0.95, h: 0.84 }, "大网格，颜色少"],
  ["蝴蝶结小兔", "/assets/patterns/level-08-bow-dog.jpg", 38, 40, 8, { x: 0.06, y: 0.05, w: 0.89, h: 0.86 }, "多个分离部件"],
  ["爱心礼盒", "/assets/patterns/level-09-heart-box.jpg", 50, 50, 9, { x: 0.04, y: 0.03, w: 0.92, h: 0.88 }, "浅色较多"],
  ["红结小狗", "/assets/patterns/level-07-bow-bunny.jpg", 41, 43, 7, { x: 0.04, y: 0.04, w: 0.91, h: 0.86 }, "对称且密集"],
  ["草莓兔", "/assets/patterns/level-10-strawberry-bunny.jpg", 48, 49, 14, { x: 0.04, y: 0.02, w: 0.93, h: 0.88 }, "颜色最多"]
].map((item, index) => ({
  uid: `level-${index + 1}`,
  id: index + 1,
  label: `第 ${index + 1} 关`,
  title: item[0],
  image: item[1],
  cols: item[2],
  rows: item[3],
  colors: item[4],
  crop: item[5],
  reason: item[6],
  custom: false
}));

Page({
  data: {
    screen: "home",
    levels: [],
    unlockedCount: 1,
    currentIndex: 0,
    currentLevel: {},
    currentCompleted: false,
    remaining: 0,
    boardWidth: 360,
    boardHeight: 360,
    palette: [],
    selectedColor: "",
    showGhost: false,
    showMistakes: true,
    showEmptyHints: true,
    modalVisible: false,
    modalMode: "complete",
    modalTitle: "",
    modalCopy: "",
    modalImage: "",
    modalPrimaryText: "下一关",
    customImageName: "",
    customImagePath: "",
    customImageInfo: null
  },

  onLoad() {
    this.levels = baseLevels.map((level) => ({ ...level }));
    this.completed = new Set(wx.getStorageSync("completedLevels") || []);
    this.state = {
      target: [],
      placed: [],
      palette: [],
      dragging: false,
      solved: false,
      longPressTimer: null,
      fireworksTimer: null,
      particles: [],
      boardCanvas: null,
      boardCtx: null,
      boardRect: null,
      buildToken: 0
    };
    this.refreshLevels();
  },

  onHide() {
    this.stopFireworks();
  },

  onUnload() {
    this.stopFireworks();
    this.releaseBoardCanvas();
  },

  onResize() {
    if (this.data.screen !== "game" || !this.data.currentLevel?.cols) return;
    const boardSize = this.getBoardSize(this.data.currentLevel);
    this.state.boardCanvas = null;
    this.state.boardCtx = null;
    this.state.boardRect = null;
    this.setData({
      boardWidth: boardSize.width,
      boardHeight: boardSize.height
    }, () => this.drawBoard());
  },

  refreshLevels() {
    const unlockedCount = this.getUnlockedCount();
    const levels = this.levels.map((level, index) => ({
      ...level,
      unlocked: level.custom || index < unlockedCount,
      completed: this.completed.has(level.uid)
    }));
    this.setData({ levels, unlockedCount });
  },

  getUnlockedCount() {
    let count = 1;
    this.levels.forEach((level, index) => {
      if (!level.custom && this.completed.has(level.uid) && index < 9) count = Math.max(count, index + 2);
    });
    return count;
  },

  startLevel(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.selectLevel(index);
  },

  deleteCustomLevel(event) {
    const index = Number(event.currentTarget.dataset.index);
    const level = this.levels[index];
    if (!level?.custom) return;
    wx.showModal({
      title: "删除关卡",
      content: `删除“${level.title}”这个自定义关卡吗？`,
      confirmText: "删除",
      confirmColor: "#ef4444",
      success: (res) => {
        if (!res.confirm) return;
        this.completed.delete(level.uid);
        if (level.image && !level.image.startsWith("/assets/")) {
          try {
            wx.getFileSystemManager().unlink({ filePath: level.image });
          } catch (error) {
            // 上传图是临时文件，删除失败时交给微信后续回收。
          }
        }
        this.levels.splice(index, 1);
        let nextIndex = this.data.currentIndex;
        if (nextIndex === index) {
          nextIndex = 0;
        } else if (nextIndex > index) {
          nextIndex -= 1;
        }
        this.setData({
          currentIndex: Math.max(0, Math.min(nextIndex, this.levels.length - 1))
        });
        this.refreshLevels();
        wx.showToast({ title: "已删除", icon: "none" });
      }
    });
  },

  selectLevel(index) {
    const level = this.levels[index];
    if (!level) return;
    this.state.placed = Array(level.cols * level.rows).fill(null);
    this.state.solved = false;
    const boardSize = this.getBoardSize(level);
    this.setData({
      screen: "game",
      currentIndex: index,
      currentLevel: level,
      currentCompleted: this.completed.has(level.uid),
      boardWidth: boardSize.width,
      boardHeight: boardSize.height,
      remaining: 0
    }, () => this.prepareLevel(level));
  },

  getBoardSize(level) {
    const info = wx.getSystemInfoSync();
    const maxWidth = Math.max(220, info.windowWidth - 28);
    const maxHeight = Math.max(260, Math.floor(info.windowHeight * 0.62));
    const aspect = level.cols / level.rows;
    let width = maxWidth;
    let height = width / aspect;
    if (height > maxHeight) {
      height = maxHeight;
      width = height * aspect;
    }
    return {
      width: Math.floor(width),
      height: Math.floor(height)
    };
  },

  showHome() {
    this.releaseBoardCanvas();
    this.stopFireworks();
    this.refreshLevels();
    this.setData({ screen: "home" });
  },

  async prepareLevel(level) {
    const buildToken = Date.now();
    this.state.buildToken = buildToken;
    this.releaseBoardCanvas();
    const built = await this.buildTarget(level);
    if (this.state.buildToken !== buildToken) {
      return;
    }
    this.state.target = built.target;
    this.state.palette = built.palette;
    this.setData({
      palette: built.palette.map((color) => ({ key: color.join(","), hex: this.toHex(color) })),
      selectedColor: built.palette[0].join(",")
    }, () => {
      this.updateRemaining();
      this.drawBoard();
    });
  },

  releaseBoardCanvas() {
    if (this.state?.boardCanvas) {
      try {
        this.state.boardCanvas.width = 1;
        this.state.boardCanvas.height = 1;
      } catch (error) {
        // 部分基础库在 canvas 隐藏时可能无法写尺寸，忽略即可。
      }
    }
    this.state.boardCanvas = null;
    this.state.boardCtx = null;
    this.state.boardRect = null;
  },

  buildTarget(level) {
    return new Promise((resolve) => {
      wx.createSelectorQuery().select("#workCanvas").fields({ node: true, size: true }).exec((res) => {
        const canvas = res[0].node;
        const ctx = canvas.getContext("2d");
        canvas.width = level.cols;
        canvas.height = level.rows;
        const image = canvas.createImage();
        image.onload = () => {
          const crop = level.crop || { x: 0, y: 0, w: 1, h: 1 };
          const sampleScale = level.custom ? 1 : level.uid === "level-3" ? 16 : 8;
          canvas.width = level.cols * sampleScale;
          canvas.height = level.rows * sampleScale;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(image, image.width * crop.x, image.height * crop.y, image.width * crop.w, image.height * crop.h, 0, 0, canvas.width, canvas.height);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          const raw = [];
          for (let i = 0; i < level.cols * level.rows; i += 1) {
            const col = i % level.cols;
            const row = Math.floor(i / level.cols);
            raw[i] = this.pickCellColor(data, canvas.width, sampleScale, col, row, level.custom);
          }
          const palette = this.choosePalette(raw, level.colors);
          const target = raw.map((pixel) => pixel ? this.nearestColor(pixel, palette).join(",") : null);
          canvas.width = 1;
          canvas.height = 1;
          image.onload = null;
          image.onerror = null;
          image.src = "";
          resolve({ target, palette });
        };
        image.src = level.image;
      });
    });
  },

  drawBoard() {
    const level = this.data.currentLevel;
    if (this.state.boardCanvas && this.state.boardCtx && this.state.boardRect) {
      this.paintBoard(level);
      return;
    }
    wx.createSelectorQuery().select("#boardCanvas").fields({ node: true, size: true, rect: true }).exec((res) => {
      const canvas = res[0].node;
      const rect = res[0];
      const dpr = wx.getSystemInfoSync().pixelRatio;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;
      this.state.boardCanvas = canvas;
      this.state.boardCtx = ctx;
      this.state.boardRect = rect;
      this.paintBoard(level);
    });
  },

  repaintBoard() {
    if (this.state.boardCanvas && this.state.boardCtx && this.state.boardRect) {
      this.paintBoard(this.data.currentLevel);
    } else {
      this.drawBoard();
    }
  },

  paintBoard(level) {
      const ctx = this.state.boardCtx;
      const rect = this.state.boardRect;
      const cell = rect.width / level.cols;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, rect.width, rect.height);
      this.paintTargetGuide(ctx, level, rect, cell);
      const paintCells = () => {
        this.state.target.forEach((target, index) => {
        const x = (index % level.cols) * cell;
        const y = Math.floor(index / level.cols) * cell;
        ctx.strokeStyle = "rgba(43,33,28,.09)";
        ctx.strokeRect(x, y, cell, cell);
        if (!target) return;
        const placed = this.state.placed[index];
        const key = placed || target;
        const color = key.split(",").map(Number);
        if (!placed && this.data.showEmptyHints) {
          ctx.fillStyle = "rgba(255,242,165,.2)";
          ctx.fillRect(x, y, cell, cell);
        }
        if (!placed && !this.data.showEmptyHints) return;
        ctx.globalAlpha = placed ? 1 : level.uid === "level-3" ? 0.88 : 0.72;
        ctx.fillStyle = this.toHex(color);
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, Math.max(2, cell * 0.41), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        if (!placed && this.data.showEmptyHints) {
          ctx.strokeStyle = "rgba(43,33,28,.52)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x + cell / 2, y + cell / 2, Math.max(2, cell * 0.34), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (placed && target !== placed && this.data.showMistakes) {
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
        }
      });
      };

      paintCells();
  },

  paintTargetGuide(ctx, level, rect, cell) {
    if (!this.state.target?.length) return;
    ctx.save();
    this.state.target.forEach((target, index) => {
      if (!target || this.state.placed[index]) return;
      const x = (index % level.cols) * cell;
      const y = Math.floor(index / level.cols) * cell;
      ctx.globalAlpha = level.uid === "level-3" ? 0.62 : 0.34;
      ctx.fillStyle = this.toHex(target.split(",").map(Number));
      ctx.fillRect(x + 0.5, y + 0.5, Math.max(1, cell - 1), Math.max(1, cell - 1));
    });
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(43,33,28,.2)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(0.5, 0.5, rect.width - 1, rect.height - 1);
    ctx.restore();
  },

  placeByTouch(touch) {
    const level = this.data.currentLevel;
    const rect = this.state.boardRect;
    if (!rect || rect.left == null || rect.top == null) return;
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    const col = Math.floor(x / (rect.width / level.cols));
    const row = Math.floor(y / (rect.height / level.rows));
    const index = row * level.cols + col;
    if (!this.state.target[index] || !this.data.selectedColor) return;
    if (this.state.placed[index] === this.state.target[index]) return;
    this.state.placed[index] = this.data.selectedColor;
    this.updateRemaining();
    this.repaintBoard();
    this.checkCompletion();
  },

  tapBoard(event) {
    if (event.detail?.x == null) return;
  },

  touchBoardStart(event) {
    const touch = event.touches[0];
    if (!touch) return;
    this.placeByTouch(touch);
    clearTimeout(this.state.longPressTimer);
    this.state.longPressTimer = setTimeout(() => {
      this.state.dragging = true;
    }, 320);
  },

  touchBoardMove(event) {
    if (!this.state.dragging) return;
    const touch = event.touches[0];
    if (touch) this.placeByTouch(touch);
  },

  touchBoardEnd() {
    clearTimeout(this.state.longPressTimer);
    this.state.dragging = false;
  },

  selectColor(event) {
    this.setData({ selectedColor: event.currentTarget.dataset.key });
  },

  updateRemaining() {
    const remaining = this.state.target.reduce((count, target, index) => !target || target === this.state.placed[index] ? count : count + 1, 0);
    this.setData({ remaining });
  },

  checkCompletion() {
    if (this.state.solved) return;
    const complete = this.state.target.every((target, index) => !target || target === this.state.placed[index]);
    if (!complete) return;
    const level = this.data.currentLevel;
    this.state.solved = true;
    this.state.placed = this.state.target.map((target, index) => target || this.state.placed[index]);
    this.completed.add(level.uid);
    wx.setStorageSync("completedLevels", [...this.completed]);
    this.setData({ currentCompleted: true, remaining: 0 });
    this.refreshLevels();
    this.showModal(level, "complete");
  },

  showModal(level, mode) {
    this.setData({
      modalVisible: true,
      modalMode: mode,
      modalTitle: mode === "complete" ? `${level.label}完成` : `${level.label}原图`,
      modalCopy: mode === "complete" ? "原图动态展示中，准备进入下一关。" : "这里可以随时查看这一关完成后的原图。",
      modalImage: level.image,
      modalPrimaryText: mode === "complete" && !level.custom && level.id < 10 ? `进入第 ${level.id + 1} 关` : "关闭"
    }, () => {
      if (mode === "complete") {
        wx.nextTick(() => this.startFireworks());
      }
    });
  },

  viewCurrentOriginal() {
    this.showModal(this.data.currentLevel, "original");
  },

  closeModal() {
    this.stopFireworks();
    this.setData({ modalVisible: false }, () => {
      if (this.data.screen === "game") {
        this.releaseBoardCanvas();
        setTimeout(() => this.drawBoard(), 80);
      }
    });
  },

  modalPrimary() {
    const level = this.data.currentLevel;
    this.closeModal();
    if (!level.custom && level.id < 10 && this.data.modalMode === "complete") {
      this.selectLevel(this.data.currentIndex + 1);
    }
  },

  goNextLevel() {
    const level = this.data.currentLevel;
    if (!this.data.currentCompleted || level.custom || level.id >= 10) return;
    this.selectLevel(this.data.currentIndex + 1);
  },

  clearLevel() {
    this.state.placed.fill(null);
    this.state.solved = false;
    this.updateRemaining();
    this.repaintBoard();
  },

  toggleGhost(event) {
    this.setData({ showGhost: event.detail.value }, () => this.repaintBoard());
  },
  toggleMistakes(event) { this.setData({ showMistakes: event.detail.value }, () => this.repaintBoard()); },
  toggleEmptyHints(event) { this.setData({ showEmptyHints: event.detail.value }, () => this.repaintBoard()); },
  chooseCustomImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sizeType: ["compressed"],
      success: (res) => {
        const path = res.tempFiles[0].tempFilePath;
        if (wx.compressImage) {
          wx.compressImage({
            src: path,
            quality: 68,
            success: (result) => this.setCustomImage(result.tempFilePath),
            fail: () => this.setCustomImage(path)
          });
        } else {
          this.setCustomImage(path);
        }
      }
    });
  },

  setCustomImage(path) {
    wx.getImageInfo({
      src: path,
      success: (info) => {
        this.setData({
          customImagePath: path,
          customImageName: "已选择图片",
          customImageInfo: info
        });
      },
      fail: () => {
        this.setData({
          customImagePath: path,
          customImageName: "已选择图片",
          customImageInfo: null
        });
      }
    });
  },

  createCustomLevel() {
    if (!this.data.customImagePath) {
      wx.showToast({ title: "先选择图片", icon: "none" });
      return;
    }
    const params = this.autoCustomParams(this.data.customImageInfo);
    const uid = `custom-${Date.now()}`;
    this.levels.push({
      uid,
      id: this.levels.length + 1,
      label: "自定义",
      title: "我的图片",
      image: this.data.customImagePath,
      cols: params.cols,
      rows: params.rows,
      colors: params.colors,
      crop: { x: 0, y: 0, w: 1, h: 1 },
      reason: `自动生成 · ${params.cols}x${params.rows} · ${params.colors} 色`,
      custom: true
    });
    this.refreshLevels();
    this.selectLevel(this.levels.length - 1);
  },

  autoCustomParams(info) {
    const width = info?.width || 1;
    const height = info?.height || 1;
    const ratio = width / height;
    const longSide = Math.max(width, height);
    const baseLong = longSide >= 1200 ? 36 : longSide >= 800 ? 32 : 28;
    let cols;
    let rows;
    if (ratio >= 1) {
      cols = baseLong;
      rows = Math.max(18, Math.round(baseLong / ratio));
    } else {
      rows = baseLong;
      cols = Math.max(18, Math.round(baseLong * ratio));
    }
    cols = Math.min(40, Math.max(18, cols));
    rows = Math.min(40, Math.max(18, rows));
    const colors = longSide >= 1200 ? 10 : longSide >= 800 ? 8 : 7;
    return { cols, rows, colors };
  },

  startFireworks() {
    this.stopFireworks();
    wx.createSelectorQuery().select("#fireworksCanvas").fields({ node: true, size: true }).exec((res) => {
      const canvas = res[0].node;
      const rect = res[0];
      const dpr = wx.getSystemInfoSync().pixelRatio;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      this.state.particles = [];
      const burst = () => {
        const x = rect.width * (0.2 + Math.random() * 0.6);
        const y = rect.height * (0.16 + Math.random() * 0.34);
        const colors = ["#f36b42", "#64c7d0", "#fff2a5", "#ffd7e6", "#5d8b73"];
        for (let i = 0; i < 24; i += 1) {
          const angle = Math.PI * 2 * i / 24;
          const speed = 1.2 + Math.random() * 3;
          this.state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 46, color: colors[i % colors.length] });
        }
      };
      burst();
      burst();
      const loop = () => {
        ctx.clearRect(0, 0, rect.width, rect.height);
        this.state.particles = this.state.particles.filter((p) => {
          p.age += 1;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.045;
          ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
          return p.age < p.life;
        });
        ctx.globalAlpha = 1;
        if (!this.state.particles.length) {
          this.state.fireworksTimer = null;
          return;
        }
        this.state.fireworksTimer = setTimeout(loop, 16);
      };
      loop();
    });
  },

  stopFireworks() {
    clearTimeout(this.state?.fireworksTimer);
    this.state.fireworksTimer = null;
    this.state.particles = [];
  },

  isBackground(r, g, b, a, isCustom = false) {
    const isNearWhite = r > 232 && g > 232 && b > 232;
    const isGridGray = Math.abs(r - g) < 8 && Math.abs(g - b) < 8 && r > 185;
    return a < 20 || isNearWhite || (!isCustom && isGridGray);
  },

  pickCellColor(data, width, scale, col, row, isCustom) {
    if (scale <= 1) {
      const offset = (row * width + col) * 4;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      const a = data[offset + 3];
      return this.isBackground(r, g, b, a, isCustom) ? null : [r, g, b];
    }

    const startX = col * scale + 1;
    const startY = row * scale + 1;
    const endX = (col + 1) * scale - 1;
    const endY = (row + 1) * scale - 1;
    let visible = 0;
    let dark = 0;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let colorCount = 0;

    for (let y = startY; y < endY; y += 1) {
      for (let x = startX; x < endX; x += 1) {
        const offset = (y * width + x) * 4;
        const r = data[offset];
        const g = data[offset + 1];
        const b = data[offset + 2];
        const a = data[offset + 3];
        if (a < 20) continue;
        visible += 1;
        const isDark = r < 115 && g < 115 && b < 115;
        const isNearWhite = r > 232 && g > 232 && b > 232;
        const isGridGray = Math.abs(r - g) < 8 && Math.abs(g - b) < 8 && r > 185;
        if (isDark) {
          dark += 1;
          continue;
        }
        if (!isNearWhite && !isGridGray) {
          sumR += r;
          sumG += g;
          sumB += b;
          colorCount += 1;
        }
      }
    }

    if (!visible) return null;
    if (colorCount >= 3) {
      return [
        Math.round(sumR / colorCount),
        Math.round(sumG / colorCount),
        Math.round(sumB / colorCount)
      ];
    }
    if (dark / visible > 0.45) return [20, 20, 20];
    if (dark >= 1 || (colorCount >= 1 && colorCount / visible < 0.12)) return [246, 246, 240];
    return null;
  },

  choosePalette(pixels, maxColors) {
    const buckets = {};
    pixels.forEach((pixel) => {
      if (!pixel) return;
      const key = pixel.map((value) => Math.round(value / 28) * 28).join(",");
      buckets[key] = (buckets[key] || 0) + 1;
    });
    return Object.entries(buckets).sort((a, b) => b[1] - a[1]).slice(0, maxColors).map(([key]) => key.split(",").map(Number));
  },

  nearestColor(pixel, palette) {
    return palette.reduce((best, color) => {
      const d = (pixel[0] - color[0]) ** 2 + (pixel[1] - color[1]) ** 2 + (pixel[2] - color[2]) ** 2;
      return d < best.distance ? { color, distance: d } : best;
    }, { color: palette[0], distance: Infinity }).color;
  },

  toHex(color) {
    return `#${color.map((value) => Math.max(0, Math.min(255, value)).toString(16).padStart(2, "0")).join("")}`;
  }
});
