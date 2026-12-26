import { useCallback, useEffect, useRef, useState } from "react";
import { TbArchive, TbArchiveOff, TbArrowLeft, TbDownload, TbFile, TbMail, TbTrash, TbUpload } from "react-icons/tb";
import { addFiles, BUCKET, formatSize } from "../../lib/attachments";
import { fullDate, statusOf } from "../../lib/inbox";
import { removeFiles, sendReply } from "../../lib/sendReply";
import { supabase } from "../../lib/supabase";
import { useToast } from "../ui/Toast";
import Composer from "./Composer";
import { Avatar, Button, ErrorBox, Loading, StatusBadge } from "./parts";

// replies(*) rather than column names, so the inbox also opens before reply-attachments.sql has been run
const COLUMNS = "id,created_at,name,email,subject,message,read_at,replied_at,archived_at,replies(*)";

const hasFiles = (e) => e.dataTransfer?.types.includes("Files");

/** One message with its replies. Opening it marks it as read. Mount with key={id}. */
export default function MessageDetail({ id, draft, onDraft, onClose, onChanged }) {
  const toast = useToast();
  const [message, setMessage] = useState(null);
  const [failed, setFailed] = useState(null); // missing | error
  const [busy, setBusy] = useState(null); // update | delete
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [dragging, setDragging] = useState(false);
  const heading = useRef(null);
  const thread = useRef(null);
  const sending = !!draft.sending;

  const load = useCallback(async () => {
    const { data, error: err } = await supabase
      .from("messages")
      .select(COLUMNS)
      .eq("id", id)
      .order("created_at", { referencedTable: "replies" })
      .maybeSingle();
    setFailed(err ? "error" : data ? null : "missing");
    if (data) setMessage(data);
    return data;
  }, [id]);

  const changedRef = useRef(onChanged);
  useEffect(() => {
    changedRef.current = onChanged;
  });
  useEffect(() => {
    let live = true;
    (async () => {
      const data = await load();
      if (!live || !data) return;
      heading.current?.focus();
      if (data.read_at) return;
      const read_at = new Date().toISOString();
      const { error: err } = await supabase.from("messages").update({ read_at }).eq("id", id);
      if (err || !live) return;
      setMessage((m) => ({ ...m, read_at }));
      changedRef.current();
    })();
    return () => {
      live = false;
    };
  }, [id, load]);

  // Runs when a reply finishes, even one that was started before leaving this message and coming back
  const wasSending = useRef(sending);
  useEffect(() => {
    const finished = wasSending.current && !sending;
    wasSending.current = sending;
    if (finished) load();
  }, [sending, load]);

  // Show a reply that was just added; opening a message starts at the top
  const replyCount = message?.replies.length;
  const lastCount = useRef(undefined);
  useEffect(() => {
    if (lastCount.current < replyCount) thread.current?.scrollTo({ top: thread.current.scrollHeight });
    lastCount.current = replyCount;
  }, [replyCount]);

  // A file dropped just outside the drop area would otherwise replace the page, and lose the draft
  useEffect(() => {
    const block = (e) => hasFiles(e) && e.preventDefault();
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, []);

  const update = async (changes, done) => {
    setBusy("update");
    setError("");
    const { error: err } = await supabase.from("messages").update(changes).eq("id", id);
    setBusy(null);
    if (err) return setError("Could not update the message. Please try again.");
    toast(done);
    onChanged();
    onClose();
  };

  const remove = async () => {
    setBusy("delete");
    setError("");
    const { error: err } = await supabase.from("messages").delete().eq("id", id);
    setBusy(null);
    setConfirming(false);
    if (err) return setError("Could not delete the message. Please try again.");
    removeFiles(id).catch(() => {}); // the message is gone either way
    toast("Message deleted");
    onDraft(null);
    onChanged();
    onClose();
  };

  const onAddFiles = (picked) => {
    if (sending) return;
    const { files, errors } = addFiles(draft.files, picked);
    onDraft({ files, error: errors.join(" ") });
  };

  const onReply = async () => {
    if (busy || sending || !draft.text.trim()) return;
    onDraft({ sending: "send", error: "" });
    const result = await sendReply(id, draft, (stage) => onDraft({ sending: stage }));
    if (result.error) return onDraft({ sending: null, error: result.error });
    onDraft({
      text: "",
      files: [],
      sending: null,
      error: result.saved ? "" : "Your reply was sent, but could not be saved here. Don't send it again.",
    });
    if (result.saved) toast("Reply sent");
    onChanged();
  };

  const download = async ({ path, name }) => {
    const { data, error: err } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60, { download: name });
    if (err) toast("Could not download the file. Please try again.");
    else window.location.assign(data.signedUrl);
  };

  const back = (
    <Button variant="ghost" onClick={onClose} aria-label="Back to messages" className="-ml-2 lg:hidden">
      <TbArrowLeft aria-hidden="true" className="text-xl" />
    </Button>
  );
  if (!message) {
    return (
      <div className="space-y-4 p-5">
        {back}
        {!failed && <Loading />}
        {failed === "missing" && <ErrorBox>This message no longer exists.</ErrorBox>}
        {failed === "error" && (
          <ErrorBox>
            Could not load this message.{" "}
            <button type="button" className="underline" onClick={load}>
              Try again
            </button>
          </ErrorBox>
        )}
      </div>
    );
  }

  const archived = !!message.archived_at;
  const locked = !!busy || sending;
  const actions = [
    { label: "Mark unread", Icon: TbMail, run: () => update({ read_at: null }, "Marked as unread") },
    archived
      ? { label: "Unarchive", Icon: TbArchiveOff, run: () => update({ archived_at: null }, "Moved back to the inbox") }
      : { label: "Archive", Icon: TbArchive, run: () => update({ archived_at: new Date().toISOString() }, "Message archived") },
    { label: "Delete", Icon: TbTrash, run: () => setConfirming(true), className: "text-red-700! dark:text-red-400!" },
  ];

  return (
    <article
      className="relative flex h-full flex-col"
      onDragOver={(e) => hasFiles(e) && !sending && setDragging(true)}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false)}
      onDrop={(e) => {
        setDragging(false);
        if (hasFiles(e)) onAddFiles([...e.dataTransfer.files]);
      }}
    >
      <header className="flex items-center gap-3 border-b border-ink/10 bg-paper-2 px-4 py-3 sm:px-6">
        {back}
        <Avatar name={message.name} className="max-sm:hidden" />
        <div className="min-w-0 flex-1">
          <h2 ref={heading} tabIndex={-1} title={message.name} className="truncate text-base font-semibold text-ink outline-none">
            {message.name}
          </h2>
          <p className="truncate text-sm text-muted" title={message.email}>
            {message.email}
          </p>
        </div>
        <div className="flex shrink-0">
          {actions.map(({ label, Icon, run, className = "" }) => (
            <Button key={label} variant="ghost" disabled={locked} onClick={run} aria-label={label} title={label} className={`px-2.5! ${className}`}>
              <Icon aria-hidden="true" className="text-lg" />
              <span className="hidden xl:inline">{label}</span>
            </Button>
          ))}
        </div>
      </header>

      <div ref={thread} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 className="font-display text-xl font-bold tracking-tight text-ink wrap-anywhere sm:text-2xl">{message.subject}</h3>
            <StatusBadge status={statusOf(message)} />
          </div>

          <div className="max-w-[90%] sm:max-w-[80%]">
            {/* Rendered by React as plain text: visitors' input is never treated as HTML */}
            <p className="w-fit whitespace-pre-wrap rounded-2xl rounded-tl-sm border border-ink/10 bg-paper-2 px-4 py-3 leading-relaxed text-ink wrap-anywhere">
              {message.message}
            </p>
            <p className="mt-1.5 text-xs text-muted">{fullDate(message.created_at)}</p>
          </div>

          {message.replies.length > 0 && (
            <section aria-label="Your replies" className="space-y-6">
              {message.replies.map((r) => (
                <div key={r.id} className="ml-auto flex max-w-[90%] flex-col items-end sm:max-w-[80%]">
                  <div className="max-w-full space-y-3 rounded-2xl rounded-tr-sm bg-violet/12 px-4 py-3 text-ink dark:bg-violet/30">
                    <p className="whitespace-pre-wrap leading-relaxed wrap-anywhere">{r.body}</p>
                    {r.attachments?.length > 0 && (
                      <ul aria-label="Files you sent" className="space-y-2">
                        {r.attachments.map((a) => (
                          <li key={a.path}>
                            <button
                              type="button"
                              onClick={() => download(a)}
                              aria-label={`Download ${a.name}`}
                              className="flex w-full items-center gap-2.5 rounded-xl bg-paper-2 px-3 py-2 text-left text-sm hover:bg-field"
                            >
                              <TbFile aria-hidden="true" className="shrink-0 text-lg text-muted" />
                              <span className="min-w-0 flex-1 truncate font-medium">{a.name}</span>
                              <span className="shrink-0 text-xs text-muted">{formatSize(a.size)}</span>
                              <TbDownload aria-hidden="true" className="shrink-0 text-ink-soft" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-muted">You · {fullDate(r.created_at)}</p>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>

      <div className="border-t border-ink/10 px-4 py-3 sm:px-6 sm:py-4">
        <div className="mx-auto max-w-3xl space-y-3">
          {error && <ErrorBox>{error}</ErrorBox>}
          <Composer
            name={message.name}
            draft={draft}
            disabled={locked}
            onText={(text) => onDraft({ text })}
            onAddFiles={onAddFiles}
            onRemoveFile={(key) => onDraft({ files: draft.files.filter((f) => f.key !== key), error: "" })}
            onSubmit={onReply}
          />
        </div>
      </div>

      {dragging && (
        <div className="pointer-events-none absolute inset-3 grid place-items-center rounded-2xl border-2 border-dashed border-violet bg-paper/90">
          <p className="flex items-center gap-2 text-lg font-semibold text-ink">
            <TbUpload aria-hidden="true" /> Drop files to attach them
          </p>
        </div>
      )}

      {confirming && (
        <ConfirmDelete name={message.name} busy={busy === "delete"} onCancel={() => setConfirming(false)} onConfirm={remove} />
      )}
    </article>
  );
}

function ConfirmDelete({ name, busy, onCancel, onConfirm }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal(); // traps focus and closes on Escape
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="i-delete-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[calc(100%-2.5rem)] max-w-md rounded-2xl border border-ink/10 bg-paper-2 p-6 text-ink shadow-xl backdrop:bg-black/50"
    >
      <h2 id="i-delete-title" className="text-lg font-semibold wrap-anywhere">
        Delete the message from {name}?
      </h2>
      <p className="mt-2 text-sm text-ink-soft">This also deletes your replies and the files you sent, so their download links stop working. It cannot be undone.</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} busy={busy}>
          Delete
        </Button>
      </div>
    </dialog>
  );
}
