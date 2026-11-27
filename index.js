// ─── QR Code Generator — custom dot rendering with qrcode-generator ─────────
(function () {
  "use strict";

  const CANVAS_SIZE = 1024;
  const MARGIN = 55; // white quiet zone in px
  const DOT_SCALE = 0.6; // dots are 60% of cell → visible gaps

  // ── Logo ──────────────────────────────────────────────
  const logo = new Image();
  logo.src = "qrImage/logo-Nest Nepal.svg";
  let logoReady = false;
  logo.onload = () => (logoReady = true);

  // ── Helpers ───────────────────────────────────────────
  function isInFinderZone(row, col, count) {
    if (row < 7 && col < 7) return true; // top-left
    if (row < 7 && col >= count - 7) return true; // top-right
    if (row >= count - 7 && col < 7) return true; // bottom-left
    return false;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawFinderPattern(ctx, ox, oy, cell) {
    const r1 = cell * 1.0; // outer radius
    const r2 = cell * 0.7;
    const r3 = cell * 0.5;

    // Outer black rounded square (7×7)
    ctx.fillStyle = "#000";
    roundRect(ctx, ox, oy, cell * 7, cell * 7, r1);
    ctx.fill();

    // White inset (5×5)
    ctx.fillStyle = "#fff";
    roundRect(ctx, ox + cell, oy + cell, cell * 5, cell * 5, r2);
    ctx.fill();

    // Inner black rounded square (3×3)
    ctx.fillStyle = "#000";
    roundRect(ctx, ox + cell * 2, oy + cell * 2, cell * 3, cell * 3, r3);
    ctx.fill();
  }

  // ── Main render ───────────────────────────────────────
  function renderQR(url) {
    const qr = qrcode(0, "H");
    qr.addData(url);
    qr.make();

    const count = qr.getModuleCount();
    const qrArea = CANVAS_SIZE - MARGIN * 2;
    const cell = qrArea / count;
    const dotR = (cell * DOT_SCALE) / 2;

    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
    const ctx = canvas.getContext("2d");

    // White background
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // ── Finder patterns ──
    drawFinderPattern(ctx, MARGIN, MARGIN, cell);
    drawFinderPattern(ctx, MARGIN + (count - 7) * cell, MARGIN, cell);
    drawFinderPattern(ctx, MARGIN, MARGIN + (count - 7) * cell, cell);

    // ── Logo exclusion zone (centre square) ──
    const logoModules = Math.ceil(count * 0.22);
    const logoStart = Math.floor((count - logoModules) / 2);
    const logoEnd = logoStart + logoModules;

    // ── Draw data dots ──
    ctx.fillStyle = "#000";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        // Skip finder zones (drawn separately)
        if (isInFinderZone(r, c, count)) continue;
        // Skip logo zone
        if (r >= logoStart && r < logoEnd && c >= logoStart && c < logoEnd)
          continue;
        if (!qr.isDark(r, c)) continue;

        const cx = MARGIN + c * cell + cell / 2;
        const cy = MARGIN + r * cell + cell / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ── Draw logo ──
    if (logoReady) {
      const zonePx = logoModules * cell;
      const centreX = MARGIN + (count * cell) / 2;
      const centreY = MARGIN + (count * cell) / 2;

      const imgAspect = logo.naturalWidth / logo.naturalHeight;
      const logoScale = 0.55; // logo fills 55% of the cleared zone
      let drawW, drawH;
      if (imgAspect >= 1) {
        drawW = zonePx * logoScale;
        drawH = drawW / imgAspect;
      } else {
        drawH = zonePx * logoScale;
        drawW = drawH * imgAspect;
      }

      ctx.drawImage(
        logo,
        centreX - drawW / 2,
        centreY - drawH / 2,
        drawW,
        drawH
      );
    }

    return canvas;
  }

  // ── DOM wiring ────────────────────────────────────────
  const form = document.getElementById("qr-form");
  const input = document.getElementById("url-input");
  const errorMsg = document.getElementById("error-msg");
  const resultSection = document.getElementById("result");
  const qrContainer = document.getElementById("qr-container");
  const downloadBtn = document.getElementById("download-btn");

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

    qrContainer.innerHTML = "";
    const canvas = renderQR(url);
    qrContainer.appendChild(canvas);
    resultSection.hidden = false;
  });

  downloadBtn.addEventListener("click", () => {
    const canvas = qrContainer.querySelector("canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.download = "qrcode.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  });
})();
