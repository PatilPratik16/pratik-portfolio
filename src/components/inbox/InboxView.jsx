import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { TbInbox, TbLogout, TbMessageCircle, TbSearch } from "react-icons/tb";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import useMessages from "../../hooks/useMessages";
import { SUBJECTS } from "../../lib/contact";
import { FILTERS, PAGE_SIZE, shortDate, statusOf } from "../../lib/inbox";
import { supabase } from "../../lib/supabase";
import ThemeToggle from "../layout/ThemeToggle";
import { useToast } from "../ui/Toast";
import MessageDetail from "./MessageDetail";
import { Avatar, Button, ErrorBox, fieldCls, Loading, StatusBadge } from "./parts";

// Kept per message while the inbox is open. `files`: [{ key, file }], `sending`: null | "upload" | "send"
const EMPTY_DRAFT = { text: "", files: [], sending: null, error: "" };

/** List on the left, open message (?m=id) on the right; small screens show one at a time. */
export default function InboxView() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const openId = params.get("m");
  const [filter, setFilter] = useState("all");
  const [subject, setSubject] = useState("");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [drafts, setDrafts] = useState({});

  const { rows, total, unread, loaded, error, pastEnd, reload } = useMessages({
    filter,
    subject,
    search,
    page,
    onArrival: (m) => toast(`New message from ${m.name}`),
  });
  useDocumentTitle(unread ? `(${unread}) Inbox` : "Inbox");

  useEffect(() => {
    if (typed === search) return;
    const timer = setTimeout(() => {
      setSearch(typed);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [typed, search]);

  useEffect(() => {
    if (pastEnd) setPage((p) => Math.max(0, p - 1));
  }, [pastEnd, page]);

  // Closing a message (also with the browser's Back button) returns focus to it in the list
  const lastOpen = useRef(null);
  useEffect(() => {
    if (!openId && lastOpen.current) document.getElementById(`msg-${lastOpen.current}`)?.focus();
    lastOpen.current = openId;
  }, [openId]);

  /** Merges `changes` into a message's draft; null discards it. */
  const patchDraft = (id, changes) => setDrafts((d) => ({ ...d, [id]: changes && { ...EMPTY_DRAFT, ...d[id], ...changes } }));

  const anySending = Object.values(drafts).some((d) => d?.sending);
  useEffect(() => {
    if (!anySending) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [anySending]);

  const close = () => setParams({});
  const logOut = async () => {
    const { error: failed } = await supabase.auth.signOut();
    if (failed) toast("Could not log out. Please try again.");
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const narrowed = filter !== "all" || subject || search;

  return (
    <div className="flex h-full flex-col">
      <header
        className={`items-center gap-3 border-b border-ink/10 bg-paper-2 px-4 py-2.5 sm:px-6 lg:flex ${openId ? "hidden" : "flex"}`}
      >
        <TbInbox aria-hidden="true" className="text-2xl text-accent" />
        <h1 className="font-display text-lg font-bold tracking-tight text-ink">Inbox</h1>
        {unread > 0 && (
          <span className="rounded-full bg-violet px-2.5 py-0.5 text-xs font-semibold text-white">{unread} unread</span>
        )}
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle quiet />
          <Button variant="ghost" onClick={logOut} disabled={anySending} aria-label="Log out">
            <TbLogout aria-hidden="true" className="text-lg" /> <span className="hidden sm:inline">Log out</span>
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] lg:grid-cols-[24rem_minmax(0,1fr)]">
        <section
          aria-label="Messages"
          className={`min-h-0 flex-col border-ink/10 bg-paper-2 lg:flex lg:border-r ${openId ? "hidden" : "flex"}`}
        >
          <div className="space-y-3 border-b border-ink/10 p-4">
            <div className="relative">
              <TbSearch aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="search"
                aria-label="Search messages"
                placeholder="Search name, email or text"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                className={`${fieldCls} pl-10 pr-3`}
              />
            </div>
            <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filter === f.id}
                  onClick={() => {
                    setFilter(f.id);
                    setPage(0);
                  }}
                  className={`min-h-8 rounded-full px-2.5 text-[13px] font-medium transition-colors ${
                    filter === f.id ? "bg-inverse text-on-inverse" : "text-ink-soft hover:bg-ink/5 hover:text-ink"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <select
              aria-label="Filter by subject"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setPage(0);
              }}
              className={`${fieldCls} px-3`}
            >
              <option value="">All subjects</option>
              {SUBJECTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {error && (
              <div className="p-4">
                <ErrorBox>
                  Could not load your messages.{" "}
                  <button type="button" className="underline" onClick={reload}>
                    Try again
                  </button>
                </ErrorBox>
              </div>
            )}
            {!loaded && <Loading />}
            {loaded && !error && rows.length === 0 && (
              <p className="p-10 text-center text-sm text-ink-soft">
                {narrowed ? "No messages match these filters." : "No messages yet. New ones will appear here."}
              </p>
            )}
            <ul className="space-y-0.5 p-2">
              {rows.map((m) => {
                const isNew = !m.read_at;
                const status = statusOf(m);
                return (
                  <li key={m.id}>
                    <button
                      id={`msg-${m.id}`}
                      type="button"
                      aria-current={openId === m.id ? "true" : undefined}
                      onClick={() => setParams({ m: m.id })}
                      className={`flex w-full gap-3 rounded-xl p-3 text-left transition-colors -outline-offset-2! ${
                        openId === m.id ? "bg-violet/12 dark:bg-violet/30" : "hover:bg-ink/5"
                      }`}
                    >
                      <Avatar name={m.name} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-2">
                          <span className={`min-w-0 flex-1 truncate text-sm text-ink ${isNew ? "font-bold" : "font-medium"}`}>{m.name}</span>
                          <span className="text-xs text-muted">{shortDate(m.created_at)}</span>
                        </span>
                        <span className="mt-0.5 flex items-center gap-2">
                          <span className={`min-w-0 flex-1 truncate text-sm text-ink ${isNew ? "font-semibold" : ""}`}>{m.subject}</span>
                          {status !== "read" && <StatusBadge status={status} />}
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-muted">{m.message}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between border-t border-ink/10 p-3">
              <Button disabled={page === 0} onClick={() => setPage(page - 1)}>
                Newer
              </Button>
              <span className="text-sm text-ink-soft">
                {page + 1} / {pages}
              </span>
              <Button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
                Older
              </Button>
            </nav>
          )}
        </section>

        <section aria-label="Open message" className={`min-h-0 ${openId ? "block" : "hidden lg:block"}`}>
          {openId ? (
            <MessageDetail
              key={openId}
              id={openId}
              draft={drafts[openId] ?? EMPTY_DRAFT}
              onDraft={(changes) => patchDraft(openId, changes)}
              onClose={close}
              onChanged={reload}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-muted">
              <TbMessageCircle aria-hidden="true" className="text-5xl opacity-50" />
              <p>Pick a message to read it.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
