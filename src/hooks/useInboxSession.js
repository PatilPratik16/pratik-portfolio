import { useCallback, useEffect, useState } from "react";
import { arrival, supabase } from "../lib/supabase";

/**
 * Who is at the inbox door. `phase`: loading | out | recovery | denied | error | in.
 * This only picks the screen; the database rules decide what can actually be read.
 */
export default function useInboxSession() {
  const [userId, setUserId] = useState(undefined); // undefined: not known yet
  const [recovery, setRecovery] = useState(arrival.recovery);
  const [access, setAccess] = useState(null); // { userId, result: in | denied | error }
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Supabase calls inside this callback can deadlock, so it only stores the result
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUserId(session?.user.id ?? null);
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_OUT") setRecovery(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    supabase.rpc("is_inbox_owner").then(({ data, error }) => {
      if (live) setAccess({ userId, result: error ? "error" : data === true ? "in" : "denied" });
    });
    return () => {
      live = false;
    };
  }, [userId, attempt]);

  const retry = useCallback(() => {
    setAccess(null);
    setAttempt((n) => n + 1);
  }, []);
  const endRecovery = useCallback(() => setRecovery(false), []);

  let phase = "loading";
  if (userId === null) phase = "out";
  else if (userId && recovery) phase = "recovery";
  else if (userId && access?.userId === userId) phase = access.result;

  return { phase, retry, endRecovery };
}
