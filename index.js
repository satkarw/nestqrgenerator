// ─── QR Code Generator — customizable canvas renderer ──────────────────────
(function () {
  "use strict";

  const CANVAS_SIZE = 1024;
  const DEFAULT_LOGO_SRC = "qrImage/logo-Nest Nepal.svg";

  const DEFAULTS = {
    fgColor: "#000000",
    bgColor: "#ffffff",
    dotStyle: "dots",
    cornerStyle: "rounded",
    dotScale: 0.6,
    margin: 55,
    logoMode: "default", // "default" | "custom" | "none"
    logoZoneRatio: 0.22,
  };

  const state = {
    url: "",
    ...DEFAULTS,
  };

  // ── Logo management ───────────────────────────────────
  const defaultLogo = new Image();
  defaultLogo.src = DEFAULT_LOGO_SRC;
  let defaultLogoReady = false;
  defaultLogo.onload = () => {
    defaultLogoReady = true;
    if (state.url && state.logoMode === "default") updateQR();
  };

  let customLogo = null;
  let customLogoReady = false;
  let customObjectUrl = null;

  // ── Helpers ───────────────────────────────────────────
  function isInFinderZone(row, col, count) {
    if (row < 7 && col < 7) return true;
    if (row < 7 && col >= count - 7) return true;
    if (row >= count - 7 && col < 7) return true;
    return false;
  }

  function drawShape(ctx, x, y, size, style) {
    if (style === "circle") {
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "rounded") {
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, size * 0.16);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, size, size);
    }
  }

  function drawFinderPattern(ctx, ox, oy, cell, fg, bg, cornerStyle) {
    const outerStyle = cornerStyle;
    const innerStyle = cornerStyle;

    ctx.fillStyle = fg;
    drawShape(ctx, ox, oy, cell * 7, outerStyle);

    ctx.fillStyle = bg;
    drawShape(ctx, ox + cell, oy + cell, cell * 5, outerStyle);

    ctx.fillStyle = fg;
    drawShape(ctx, ox + cell * 2, oy + cell * 2, cell * 3, innerStyle);
  }

  // ── Main render ───────────────────────────────────────
  function renderQR(url, opts) {
    const qr = qrcode(0, "H");
    qr.addData(url);
    qr.make();

    const count = qr.getModuleCount();
    const qrArea = CANVAS_SIZE - opts.margin * 2;
    const cell = qrArea / count;

    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
    const ctx = canvas.getContext("2d");

    // Background
    ctx.fillStyle = opts.bgColor;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Finder patterns
    drawFinderPattern(ctx, opts.margin, opts.margin, cell, opts.fgColor, opts.bgColor, opts.cornerStyle);
    drawFinderPattern(ctx, opts.margin + (count - 7) * cell, opts.margin, cell, opts.fgColor, opts.bgColor, opts.cornerStyle);
    drawFinderPattern(ctx, opts.margin, opts.margin + (count - 7) * cell, cell, opts.fgColor, opts.bgColor, opts.cornerStyle);

    // Logo exclusion zone
    const activeLogo =
      opts.logoMode === "default" && defaultLogoReady
        ? defaultLogo
        : opts.logoMode === "custom" && customLogoReady
        ? customLogo
        : null;

    const hasLogoZone = opts.logoMode !== "none";
    const logoModules = hasLogoZone ? Math.ceil(count * opts.logoZoneRatio) : 0;
    const logoStart = Math.floor((count - logoModules) / 2);
    const logoEnd = logoStart + logoModules;

    // Data modules
    ctx.fillStyle = opts.fgColor;
    const dotSize = cell * opts.dotScale;
    const dotOffset = (cell - dotSize) / 2;
    const dotRadius = dotSize / 2;

    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (isInFinderZone(r, c, count)) continue;
        if (hasLogoZone && r >= logoStart && r < logoEnd && c >= logoStart && c < logoEnd) {
          continue;
        }
        if (!qr.isDark(r, c)) continue;

        const x = opts.margin + c * cell;
        const y = opts.margin + r * cell;

        if (opts.dotStyle === "dots") {
          ctx.beginPath();
          ctx.arc(x + cell / 2, y + cell / 2, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        } else if (opts.dotStyle === "rounded") {
          ctx.beginPath();
          ctx.roundRect(x + dotOffset, y + dotOffset, dotSize, dotSize, dotSize * 0.28);
          ctx.fill();
        } else {
          ctx.fillRect(x + dotOffset, y + dotOffset, dotSize, dotSize);
        }
      }
    }

    // Center logo
    if (activeLogo) {
      const zonePx = logoModules * cell;
      const centreX = opts.margin + (count * cell) / 2;
      const centreY = opts.margin + (count * cell) / 2;

      const imgAspect =
        (activeLogo.naturalWidth || 1) / (activeLogo.naturalHeight || 1);
      const logoFill = 0.65;
      let drawW, drawH;
      if (imgAspect >= 1) {
        drawW = zonePx * logoFill;
        drawH = drawW / imgAspect;
      } else {
        drawH = zonePx * logoFill;
        drawW = drawH * imgAspect;
      }

      ctx.drawImage(
        activeLogo,
        centreX - drawW / 2,
        centreY - drawH / 2,
        drawW,
        drawH
      );
    }

    return canvas;
  }

  // ── DOM elements ──────────────────────────────────────
  const form = document.getElementById("qr-form");
  const input = document.getElementById("url-input");
  const errorMsg = document.getElementById("error-msg");
  const resultSection = document.getElementById("result");
  const qrContainer = document.getElementById("qr-container");
  const downloadBtn = document.getElementById("download-btn");
  const customizeBtn = document.getElementById("customize-btn");
  const customizePanel = document.getElementById("customize-panel");

  const optFg = document.getElementById("opt-fg");
  const optFgVal = document.getElementById("opt-fg-val");
  const optBg = document.getElementById("opt-bg");
  const optBgVal = document.getElementById("opt-bg-val");
  const optDotStyle = document.getElementById("opt-dot-style");
  const optCornerStyle = document.getElementById("opt-corner-style");
  const optDotSize = document.getElementById("opt-dot-size");
  const optDotSizeVal = document.getElementById("opt-dot-size-val");
  const optMargin = document.getElementById("opt-margin");
  const optMarginVal = document.getElementById("opt-margin-val");
  const optLogoFile = document.getElementById("opt-logo-file");
  const optLogoDefault = document.getElementById("opt-logo-default");
  const optLogoNone = document.getElementById("opt-logo-none");
  const logoNameEl = document.getElementById("logo-name");
  const logoSizeRow = document.getElementById("logo-size-row");
  const optLogoSize = document.getElementById("opt-logo-size");
  const optLogoSizeVal = document.getElementById("opt-logo-size-val");
  const resetBtn = document.getElementById("reset-btn");

  function updateQR() {
    if (!state.url) return;
    qrContainer.innerHTML = "";
    qrContainer.appendChild(renderQR(state.url, state));
  }

  function syncLogoButtons() {
    optLogoDefault.classList.toggle("active", state.logoMode === "default");
    optLogoNone.classList.toggle("active", state.logoMode === "none");
    logoSizeRow.hidden = state.logoMode === "none";
  }

  function syncControlsToState() {
    optFg.value = state.fgColor;
    optFgVal.textContent = state.fgColor;
    optBg.value = state.bgColor;
    optBgVal.textContent = state.bgColor;
    optDotStyle.value = state.dotStyle;
    optCornerStyle.value = state.cornerStyle;
    optDotSize.value = state.dotScale;
    optDotSizeVal.textContent = Math.round(state.dotScale * 100) + "%";
    optMargin.value = state.margin;
    optMarginVal.textContent = state.margin + "px";
    optLogoSize.value = state.logoZoneRatio;
    optLogoSizeVal.textContent = Math.round(state.logoZoneRatio * 100) + "%";
    if (state.logoMode === "default") logoNameEl.textContent = "Nest Nepal";
    else if (state.logoMode === "none") logoNameEl.textContent = "None";
    syncLogoButtons();
  }

  // ── Events ────────────────────────────────────────────
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    errorMsg.hidden = true;

    const url = input.value.trim();
    if (!url) {
      errorMsg.hidden = false;
      return;
    }
    try {
      new URL(url);
    } catch {
      errorMsg.hidden = false;
      return;
    }

    state.url = url;
    updateQR();
    resultSection.hidden = false;
  });

  customizeBtn.addEventListener("click", () => {
    const isOpen = !customizePanel.hidden;
    customizePanel.hidden = isOpen;
    customizeBtn.setAttribute("aria-expanded", String(!isOpen));
  });

  optFg.addEventListener("input", () => {
    state.fgColor = optFg.value;
    optFgVal.textContent = state.fgColor;
    updateQR();
  });

  optBg.addEventListener("input", () => {
    state.bgColor = optBg.value;
    optBgVal.textContent = state.bgColor;
    updateQR();
  });

  optDotStyle.addEventListener("change", () => {
    state.dotStyle = optDotStyle.value;
    updateQR();
  });

  optCornerStyle.addEventListener("change", () => {
    state.cornerStyle = optCornerStyle.value;
    updateQR();
  });

  optDotSize.addEventListener("input", () => {
    state.dotScale = parseFloat(optDotSize.value);
    optDotSizeVal.textContent = Math.round(state.dotScale * 100) + "%";
    updateQR();
  });

  optMargin.addEventListener("input", () => {
    state.margin = parseInt(optMargin.value, 10);
    optMarginVal.textContent = state.margin + "px";
    updateQR();
  });

  optLogoSize.addEventListener("input", () => {
    state.logoZoneRatio = parseFloat(optLogoSize.value);
    optLogoSizeVal.textContent = Math.round(state.logoZoneRatio * 100) + "%";
    updateQR();
  });

  optLogoDefault.addEventListener("click", () => {
    state.logoMode = "default";
    logoNameEl.textContent = "Nest Nepal";
    syncLogoButtons();
    updateQR();
  });

  optLogoNone.addEventListener("click", () => {
    state.logoMode = "none";
    logoNameEl.textContent = "None";
    syncLogoButtons();
    updateQR();
  });

  optLogoFile.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (customObjectUrl) URL.revokeObjectURL(customObjectUrl);
    customObjectUrl = URL.createObjectURL(file);

    customLogoReady = false;
    customLogo = new Image();
    customLogo.onload = () => {
      customLogoReady = true;
      state.logoMode = "custom";
      logoNameEl.textContent = file.name.length > 18
        ? file.name.slice(0, 15) + "..."
        : file.name;
      syncLogoButtons();
      updateQR();
    };
    customLogo.src = customObjectUrl;
    optLogoFile.value = "";
  });

  resetBtn.addEventListener("click", () => {
    Object.assign(state, DEFAULTS);
    syncControlsToState();
    updateQR();
  });

  downloadBtn.addEventListener("click", () => {
    const canvas = qrContainer.querySelector("canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.download = "qrcode.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  });

  syncControlsToState();
})();
