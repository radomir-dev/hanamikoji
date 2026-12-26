function FileRow({ file, busy, onFile, onSendFile }) {
  return (
    <div className="upload-row">
      <label className="ghost upload-file">
        Wybierz plik JSON
        <input
          type="file"
          accept=".json,.logs,application/json"
          onChange={(event) => onFile(event.target.files?.[0] || null)}
        />
      </label>
      <span className="upload-file-name">{file ? file.name : "Nie wybrano pliku"}</span>
      <button type="button" className="primary" disabled={!file || busy} onClick={onSendFile}>
        Wyślij plik
      </button>
    </div>
  );
}

function TextArea({ text, busy, onText }) {
  return (
    <textarea
      className="upload-text"
      spellCheck="false"
      placeholder='{"data": {"logs": [...]}}'
      disabled={busy}
      value={text}
      onChange={(event) => onText(event.target.value)}
    />
  );
}

export function UploadPanel({ file, text, busy, error, onFile, onText, onSendFile, onSendText }) {
  return (
    <section className="log-upload">
      <p className="eyebrow">Log BGA</p>
      <h1>Wczytaj log</h1>
      <p className="step-detail">Wyślij plik JSON z logiem partii albo wklej jego treść.</p>
      <FileRow file={file} busy={busy} onFile={onFile} onSendFile={onSendFile} />
      <div className="upload-divider">albo wklej treść pliku JSON</div>
      <TextArea text={text} busy={busy} onText={onText} />
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="upload-actions">
        <button type="button" className="primary" disabled={busy} onClick={onSendText}>
          Wyślij treść
        </button>
      </div>
    </section>
  );
}
