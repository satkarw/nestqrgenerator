// ─── QR Code Generator using qr-code-styling ────────────────────────────────
(function () {
  "use strict";

  const form = document.getElementById("qr-form");
  const input = document.getElementById("url-input");
  const errorMsg = document.getElementById("error-msg");
  const resultSection = document.getElementById("result");
  const qrContainer = document.getElementById("qr-container");
  const downloadBtn = document.getElementById("download-btn");

  let qrCode = null;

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

    // Clear previous QR
    qrContainer.innerHTML = "";

    qrCode = new QRCodeStyling({
      width: 1024,
      height: 1024,
      type: "canvas",
      data: url,
      dotsOptions: {
        color: "#000000",
        type: "square",
      },
      backgroundOptions: {
        color: "#ffffff",
      },
      cornersSquareOptions: {
        color: "#000000",
        type: "square",
      },
      cornersDotOptions: {
        color: "#000000",
        type: "square",
      },
      margin: 40,
      image: "qrImage/logo-Nest Nepal.svg",
      imageOptions: {
        crossOrigin: "anonymous",
        margin: 6,
        imageSize: 0.2,
        hideBackgroundDots: true,
      },
      qrOptions: {
        errorCorrectionLevel: "H",
      },
    });

    qrCode.append(qrContainer);
    resultSection.hidden = false;
  });

  downloadBtn.addEventListener("click", () => {
    if (qrCode) {
      qrCode.download({
        name: "qrcode",
        extension: "png",
      });
    }
  });
})();
