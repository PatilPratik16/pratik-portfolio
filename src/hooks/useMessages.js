import { useCallback, useEffect, useRef, useState } from "react";
import { applyFilter, likePattern, PAGE_SIZE } from "../lib/inbox";
import { supabase } from "../lib/supabase";

const COLUMNS = "id,created_at,name,email,subject,message,read_at,replied_at,archived_at";
const POLL_MS = 60_000; // safety net for when live updates drop

/** One page of messages plus the unread count, kept fresh. `onArrival(message)` runs for each new message. */
export default function useMessages({ filter, subject, search, page, onArrival }) {
  const [state, setState] = useState({ rows: [], total: 0, unread: 0, loaded: false, error: false });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  const arrivalRef = useRef(onArrival);
  useEffect(() => {
    arrivalRef.current = onArrival;
  });

  useEffect(() => {
    let live = true;
    (async () => {
      let query = applyFilter(supabase.from("messages").select(COLUMNS, { count: "exact" }), filter);
      if (subject) query = query.eq("subject", subject);
      if (search.trim()) query = query.ilike("search_text", likePattern(search));
      const [list, unread] = await Promise.all([
        query
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1),
        applyFilter(supabase.from("messages").select("id", { count: "exact", head: true }), "new"),
      ]);
      if (!live) return;
      // PGRST103: this page no longer exists, e.g. after deleting its last message
      const pastEnd = list.error?.code === "PGRST103";
      if (list.error && !pastEnd) return setState((s) => ({ ...s, loaded: true, error: true }));
      setState((s) => ({
        rows: list.data ?? [],
        total: list.count ?? 0,
        unread: unread.error ? s.unread : (unread.count ?? 0),
        loaded: true,
        error: false,
        pastEnd,
      }));
    })();
    return () => {
      live = false;
    };
  }, [filter, subject, search, page, version]);

  useEffect(() => {
    const channel = supabase
      .channel("inbox")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, (change) => {
        if (change.eventType === "INSERT") arrivalRef.current?.(change.new);
        reload();
      })
      .subscribe();
    const onVisible = () => document.visibilityState === "visible" && reload();
    const poll = setInterval(onVisible, POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [reload]);

  return { ...state, reload };
}
