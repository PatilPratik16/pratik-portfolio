import { useRef } from "react";
import { TbFile, TbPaperclip, TbSend, TbX } from "react-icons/tb";
import { formatSize, MAX_FILE_BYTES, MAX_FILES } from "../../lib/attachments";
import { REPLY_LIMIT } from "../../lib/inbox";
import { Button, ErrorBox } from "./parts";

const LABELS = { upload: "Uploading…", send: "Sending…" };

/** Reply box with attachments. `draft` is described in InboxView. */
export default function Composer({ name, draft, disabled, onText, onAddFiles, onRemoveFile, onSubmit }) {
  const picker = useRef(null);
  const text = useRef(null);
  const { files, sending } = draft;

  const onPaste = (e) => {
    // Text copied from Word or Excel also carries a picture of itself: then only the text is wanted
    if (!e.clipboardData.files.length || e.clipboardData.types.includes("text/plain")) return;
    e.preventDefault();
    onAddFiles([...e.clipboardData.files]);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-3"
    >
      {draft.error && <ErrorBox>{draft.error}</ErrorBox>}
      <div className="rounded-2xl border border-ink/15 bg-field shadow-sm focus-within:border-violet focus-within:ring-2 focus-within:ring-violet/25">
        <label htmlFor="i-reply" className="sr-only">
          Reply to {name}
        </label>
        <textarea
          ref={text}
          id="i-reply"
          rows={3}
          maxLength={REPLY_LIMIT}
          placeholder={`Reply to ${name}…`}
          value={draft.text}
          disabled={!!sending}
          onChange={(e) => onText(e.target.value)}
          onPaste={onPaste}
          className="block max-h-[30dvh] min-h-20 w-full resize-none rounded-2xl bg-transparent px-4 py-3 text-base text-ink outline-none field-sizing-content placeholder:text-muted sm:text-sm"
        />

        {files.length > 0 && (
          <ul aria-label="Attached files" className="flex max-h-28 flex-wrap gap-2 overflow-y-auto px-3 pb-2">
            {files.map(({ key, file }) => (
              <li key={key} className="flex max-w-full items-center gap-2 rounded-lg bg-ink/5 py-1 pl-2.5 pr-1 text-sm text-ink">
                <TbFile aria-hidden="true" className="shrink-0 text-muted" />
                <span className="max-w-48 truncate" title={file.name}>
                  {file.name}
                </span>
                <span className="shrink-0 text-xs text-muted">{formatSize(file.size)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  disabled={!!sending}
                  onClick={() => {
                    onRemoveFile(key);
                    text.current?.focus();
                  }}
                  className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-ink/10 hover:text-ink disabled:opacity-50"
                >
                  <TbX aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center gap-2 p-2">
          <input
            ref={picker}
            type="file"
            multiple
            hidden
            data-testid="files"
            onChange={(e) => {
              onAddFiles([...e.target.files]);
              e.target.value = ""; // so the same file can be picked again after removing it
            }}
          />
          <Button variant="ghost" disabled={!!sending || files.length >= MAX_FILES} onClick={() => picker.current.click()}>
            <TbPaperclip aria-hidden="true" className="text-lg" /> Attach files
          </Button>
          <span className="hidden min-w-0 truncate text-xs text-muted sm:block">
            {files.length && !draft.text.trim()
              ? "Write a short message to go with your files"
              : `Up to ${MAX_FILES} files, ${formatSize(MAX_FILE_BYTES)} each`}
          </span>
          <Button type="submit" variant="primary" busy={!!sending} disabled={disabled || !draft.text.trim()} className="ml-auto shrink-0">
            {!sending && <TbSend aria-hidden="true" />} {LABELS[sending] ?? "Send"}
          </Button>
        </div>
      </div>
    </form>
  );
}
