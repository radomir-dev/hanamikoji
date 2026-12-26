import { esc } from "./ui.js";

export function renderUpload(state) {
  const busy = state.uploadBusy;
  const file = state.uploadFile;
  return `<section class="log-upload">` +
    `<p class="eyebrow">Log BGA</p><h1>Wczytaj log</h1>` +
    `<p class="step-detail">Wyślij plik JSON z logiem partii albo wklej jego treść.</p>` +
    `<div class="upload-row">` +
    `<label class="ghost upload-file">Wybierz plik JSON` +
    `<input type="file" accept=".json,.logs,application/json" data-log-file></label>` +
    `<span class="upload-file-name">${esc(file ? file.name : "Nie wybrano pliku")}</span>` +
    `<button type="button" class="primary" data-send-file ${file && !busy ? "" : "disabled"}>Wyślij plik</button>` +
    `</div>` +
    `<div class="upload-divider">albo wklej treść pliku JSON</div>` +
    `<textarea class="upload-text" data-log-text spellcheck="false" placeholder='{"data": {"logs": [...]}}' ` +
    `${busy ? "disabled" : ""}>${esc(state.uploadText)}</textarea>` +
    (state.uploadError ? `<p class="form-error" role="alert">${esc(state.uploadError)}</p>` : "") +
    `<div class="upload-actions"><button type="button" class="primary" data-send-text ${busy ? "disabled" : ""}>Wyślij treść</button></div>` +
    `</section>`;
}

export function createUploader(state, render) {
  function parseLog(text) {
    const trimmed = text.trim();
    if (!trimmed) throw new Error("Pusta treść — wybierz plik albo wklej JSON.");
    try {
      return JSON.parse(trimmed);
    } catch (error) {
      throw new Error(`Nieprawidłowy JSON: ${error.message}`);
    }
  }

  async function uploadPayload(payload) {
    state.uploadBusy = true;
    state.uploadError = "";
    render();
    try {
      const response = await fetch("/api/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      let data = {};
      try { data = await response.json(); } catch { throw new Error(`Nieprawidłowa odpowiedź serwera (${response.status})`); }
      if (!response.ok) throw new Error(data.error || `Błąd serwera (${response.status})`);
      state.data = data;
      state.selection = data.hero;
      state.index = 0;
      state.mode = null;
      state.error = "";
      state.uploadOpen = false;
      Object.assign(state, { uploadFile: null, uploadText: "", uploadError: "", uploadBusy: false });
    } catch (error) {
      state.uploadBusy = false;
      state.uploadError = error.message;
    }
    render();
  }

  async function sendFile() {
    if (!state.uploadFile) return;
    let payload;
    try {
      payload = parseLog(await state.uploadFile.text());
    } catch (error) {
      state.uploadError = error.message;
      render();
      return;
    }
    await uploadPayload(payload);
  }

  function sendText() {
    try {
      uploadPayload(parseLog(state.uploadText));
    } catch (error) {
      state.uploadError = error.message;
      render();
    }
  }

  return { sendFile, sendText };
}
