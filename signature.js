/**
 * Core logic for the Arabic Signature Generator.
 *
 * When loaded directly in a browser the IIFE at the bottom wires up
 * DOM event listeners automatically.  The individual functions are also
 * exported (via `module.exports`) when running under Node/Jest so they
 * can be unit-tested in isolation.
 */

/**
 * Update the signature preview element with the current input value and
 * selected font.
 *
 * @param {HTMLInputElement} nameInput  – the text input element
 * @param {HTMLSelectElement} fontSelect – the font <select> element
 * @param {HTMLElement} signatureText   – the element that displays the signature
 */
function updateSignature(nameInput, fontSelect, signatureText) {
  var name = nameInput.value;
  var font = fontSelect.value;
  signatureText.textContent = name || "\u0627\u0644\u062A\u0648\u0642\u064A\u0639";
  signatureText.style.fontFamily = font;
}

/**
 * Render the signature preview to a canvas via html2canvas and trigger a
 * PNG download.
 *
 * @param {HTMLElement} preview    – the container element to capture
 * @param {Function}    html2canvas – the html2canvas library function
 * @returns {Promise}  resolves after the download link has been clicked
 */
function downloadSignature(preview, html2canvas) {
  return html2canvas(preview).then(function (canvas) {
    var link = document.createElement("a");
    link.download = "arabic-signature.png";
    link.href = canvas.toDataURL();
    link.click();
  });
}

/**
 * Wire up the interactive event listeners for the generator UI.
 *
 * @param {Document} doc – the document to query (defaults to `document`)
 */
function initSignatureApp(doc) {
  doc = doc || document;
  var nameInput = doc.getElementById("nameInput");
  var fontSelect = doc.getElementById("fontSelect");
  var signatureText = doc.getElementById("signature-text");

  function onUpdate() {
    updateSignature(nameInput, fontSelect, signatureText);
  }

  nameInput.addEventListener("input", onUpdate);
  fontSelect.addEventListener("change", onUpdate);

  // Expose download handler on the button (called via onclick in HTML)
  var downloadBtn = doc.querySelector(".button-download");
  if (downloadBtn) {
    downloadBtn.addEventListener("click", function () {
      var preview = doc.getElementById("signature-preview");
      // html2canvas is loaded globally via CDN
      if (typeof html2canvas === "function") {
        downloadSignature(preview, html2canvas);
      }
    });
  }
}

// ---------- Browser bootstrap ----------
if (typeof window !== "undefined" && typeof module === "undefined") {
  document.addEventListener("DOMContentLoaded", function () {
    initSignatureApp(document);
  });
}

// ---------- Node / Jest exports ----------
if (typeof module !== "undefined" && module.exports) {
  module.exports = { updateSignature: updateSignature, downloadSignature: downloadSignature, initSignatureApp: initSignatureApp };
}
