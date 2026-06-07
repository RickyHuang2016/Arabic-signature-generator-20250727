/**
 * @jest-environment jsdom
 */

const { updateSignature, downloadSignature, initSignatureApp } = require("./signature");

// ---------------------------------------------------------------------------
// Helper – build the minimal DOM that the signature app expects
// ---------------------------------------------------------------------------
function buildDOM() {
  document.body.innerHTML = `
    <input type="text" id="nameInput" />
    <select id="fontSelect">
      <option value="NotoNaskhArabic">Noto Naskh Arabic</option>
      <option value="Harmattan">Harmattan</option>
      <option value="ElMessiri">El Messiri</option>
      <option value="Amiri">Amiri</option>
    </select>
    <div id="signature-preview">
      <div id="signature-text">\u0627\u0644\u062A\u0648\u0642\u064A\u0639</div>
    </div>
    <button class="button-download">Download Signature</button>
  `;
}

// ---------------------------------------------------------------------------
// updateSignature
// ---------------------------------------------------------------------------
describe("updateSignature", () => {
  let nameInput, fontSelect, signatureText;

  beforeEach(() => {
    buildDOM();
    nameInput = document.getElementById("nameInput");
    fontSelect = document.getElementById("fontSelect");
    signatureText = document.getElementById("signature-text");
  });

  test("sets the signature text to the input value", () => {
    nameInput.value = "\u0645\u062D\u0645\u062F";
    updateSignature(nameInput, fontSelect, signatureText);
    expect(signatureText.textContent).toBe("\u0645\u062D\u0645\u062F");
  });

  test("falls back to the default placeholder when input is empty", () => {
    nameInput.value = "";
    updateSignature(nameInput, fontSelect, signatureText);
    expect(signatureText.textContent).toBe("\u0627\u0644\u062A\u0648\u0642\u064A\u0639");
  });

  test("applies the selected font family", () => {
    fontSelect.value = "Harmattan";
    updateSignature(nameInput, fontSelect, signatureText);
    expect(signatureText.style.fontFamily).toBe("Harmattan");
  });

  test("updates both text and font in a single call", () => {
    nameInput.value = "\u0639\u0644\u064A";
    fontSelect.value = "ElMessiri";
    updateSignature(nameInput, fontSelect, signatureText);
    expect(signatureText.textContent).toBe("\u0639\u0644\u064A");
    expect(signatureText.style.fontFamily).toBe("ElMessiri");
  });

  test("handles whitespace-only input as non-empty", () => {
    nameInput.value = "   ";
    updateSignature(nameInput, fontSelect, signatureText);
    expect(signatureText.textContent).toBe("   ");
  });

  test("uses the first option when fontSelect has not been changed", () => {
    nameInput.value = "test";
    updateSignature(nameInput, fontSelect, signatureText);
    expect(signatureText.style.fontFamily).toBe("NotoNaskhArabic");
  });
});

// ---------------------------------------------------------------------------
// downloadSignature
// ---------------------------------------------------------------------------
describe("downloadSignature", () => {
  let preview;

  beforeEach(() => {
    buildDOM();
    preview = document.getElementById("signature-preview");
  });

  test("calls html2canvas with the preview element", async () => {
    const fakeCanvas = { toDataURL: jest.fn(() => "data:image/png;base64,abc") };
    const fakeHtml2canvas = jest.fn(() => Promise.resolve(fakeCanvas));

    await downloadSignature(preview, fakeHtml2canvas);
    expect(fakeHtml2canvas).toHaveBeenCalledWith(preview);
  });

  test("creates a download link with the correct filename", async () => {
    const fakeCanvas = { toDataURL: jest.fn(() => "data:image/png;base64,abc") };
    const fakeHtml2canvas = jest.fn(() => Promise.resolve(fakeCanvas));

    const clickSpy = jest.fn();
    const origCreateElement = document.createElement.bind(document);
    jest.spyOn(document, "createElement").mockImplementation((tag) => {
      const el = origCreateElement(tag);
      if (tag === "a") {
        el.click = clickSpy;
      }
      return el;
    });

    await downloadSignature(preview, fakeHtml2canvas);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    document.createElement.mockRestore();
  });

  test("sets the download attribute to arabic-signature.png", async () => {
    const fakeCanvas = { toDataURL: jest.fn(() => "data:image/png;base64,xyz") };
    const fakeHtml2canvas = jest.fn(() => Promise.resolve(fakeCanvas));

    let capturedLink = null;
    const origCreateElement = document.createElement.bind(document);
    jest.spyOn(document, "createElement").mockImplementation((tag) => {
      const el = origCreateElement(tag);
      if (tag === "a") {
        el.click = jest.fn();
        capturedLink = el;
      }
      return el;
    });

    await downloadSignature(preview, fakeHtml2canvas);
    expect(capturedLink.download).toBe("arabic-signature.png");
    expect(capturedLink.href).toContain("data:image/png;base64,xyz");
    document.createElement.mockRestore();
  });

  test("propagates html2canvas rejection", async () => {
    const err = new Error("render failed");
    const failingHtml2canvas = jest.fn(() => Promise.reject(err));
    await expect(downloadSignature(preview, failingHtml2canvas)).rejects.toThrow("render failed");
  });
});

// ---------------------------------------------------------------------------
// initSignatureApp – event wiring
// ---------------------------------------------------------------------------
describe("initSignatureApp", () => {
  beforeEach(() => {
    buildDOM();
  });

  test("updates signature text on input event", () => {
    initSignatureApp(document);
    const nameInput = document.getElementById("nameInput");
    const signatureText = document.getElementById("signature-text");

    nameInput.value = "\u0641\u0627\u0637\u0645\u0629";
    nameInput.dispatchEvent(new Event("input"));

    expect(signatureText.textContent).toBe("\u0641\u0627\u0637\u0645\u0629");
  });

  test("updates font on change event", () => {
    initSignatureApp(document);
    const fontSelect = document.getElementById("fontSelect");
    const signatureText = document.getElementById("signature-text");

    fontSelect.value = "Amiri";
    fontSelect.dispatchEvent(new Event("change"));

    expect(signatureText.style.fontFamily).toBe("Amiri");
  });

  test("shows default text when input is cleared", () => {
    initSignatureApp(document);
    const nameInput = document.getElementById("nameInput");
    const signatureText = document.getElementById("signature-text");

    nameInput.value = "abc";
    nameInput.dispatchEvent(new Event("input"));
    expect(signatureText.textContent).toBe("abc");

    nameInput.value = "";
    nameInput.dispatchEvent(new Event("input"));
    expect(signatureText.textContent).toBe("\u0627\u0644\u062A\u0648\u0642\u064A\u0639");
  });

  test("download button click handler does not throw when html2canvas is unavailable", () => {
    initSignatureApp(document);
    const btn = document.querySelector(".button-download");
    // html2canvas is not defined globally – click should not throw
    expect(() => btn.click()).not.toThrow();
  });

  test("download button invokes html2canvas when it is available globally", async () => {
    const fakeCanvas = { toDataURL: jest.fn(() => "data:image/png;base64,test") };
    const fakeHtml2canvas = jest.fn(() => Promise.resolve(fakeCanvas));
    global.html2canvas = fakeHtml2canvas;

    initSignatureApp(document);
    const btn = document.querySelector(".button-download");
    btn.click();

    // Allow the promise chain inside the click handler to resolve
    await new Promise((r) => setTimeout(r, 0));

    expect(fakeHtml2canvas).toHaveBeenCalledWith(document.getElementById("signature-preview"));
    delete global.html2canvas;
  });

  test("works when download button is absent from the DOM", () => {
    document.querySelector(".button-download").remove();
    expect(() => initSignatureApp(document)).not.toThrow();
  });

  test("multiple input events update correctly each time", () => {
    initSignatureApp(document);
    const nameInput = document.getElementById("nameInput");
    const signatureText = document.getElementById("signature-text");

    const names = ["\u0623\u062D\u0645\u062F", "\u0633\u0627\u0631\u0629", "\u062E\u0627\u0644\u062F"];
    names.forEach((name) => {
      nameInput.value = name;
      nameInput.dispatchEvent(new Event("input"));
      expect(signatureText.textContent).toBe(name);
    });
  });

  test("font and text update independently", () => {
    initSignatureApp(document);
    const nameInput = document.getElementById("nameInput");
    const fontSelect = document.getElementById("fontSelect");
    const signatureText = document.getElementById("signature-text");

    // Change font first – text should remain default
    fontSelect.value = "Harmattan";
    fontSelect.dispatchEvent(new Event("change"));
    expect(signatureText.style.fontFamily).toBe("Harmattan");
    expect(signatureText.textContent).toBe("\u0627\u0644\u062A\u0648\u0642\u064A\u0639");

    // Now type a name – font should stay, text should change
    nameInput.value = "\u0646\u0648\u0631";
    nameInput.dispatchEvent(new Event("input"));
    expect(signatureText.textContent).toBe("\u0646\u0648\u0631");
    expect(signatureText.style.fontFamily).toBe("Harmattan");
  });
});
