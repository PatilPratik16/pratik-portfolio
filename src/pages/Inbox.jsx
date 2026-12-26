import { useEffect } from "react";
import { Gate, LoginForm, NewPasswordForm } from "../components/inbox/AuthForms";
import InboxView from "../components/inbox/InboxView";
import { Button, ErrorBox, Loading } from "../components/inbox/parts";
import { ToastProvider } from "../components/ui/Toast";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useInboxSession from "../hooks/useInboxSession";
import { supabase } from "../lib/supabase";

/** Private inbox for contact form messages. Setup: docs/INBOX_SETUP.md */
export default function Inbox() {
  useDocumentTitle("Inbox");
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.append(meta);
    return () => meta.remove();
  }, []);

  return (
    <main id="main" className="h-dvh overflow-y-auto">
      {supabase ? (
        <ToastProvider quiet>
          <Door />
        </ToastProvider>
      ) : (
        <Gate title="Not set up yet">
          <p className="text-ink-soft">The Supabase variables are missing. See docs/INBOX_SETUP.md.</p>
        </Gate>
      )}
    </main>
  );
}

function Door() {
  const { phase, retry, endRecovery } = useInboxSession();
  const logOut = <Button onClick={() => supabase.auth.signOut()}>Log out</Button>;

  if (phase === "in") return <InboxView />;
  if (phase === "out") return <LoginForm />;
  if (phase === "recovery") return <NewPasswordForm onDone={endRecovery} />;
  if (phase === "denied") {
    return (
      <Gate title="No access">
        <p className="mb-6 text-ink-soft">This account can&apos;t open the inbox.</p>
        {logOut}
      </Gate>
    );
  }
  if (phase === "error") {
    return (
      <Gate title="Can't connect">
        <ErrorBox>Could not check your access. The database may be paused or unreachable.</ErrorBox>
        <div className="mt-6 flex gap-3">
          <Button variant="primary" onClick={retry}>
            Try again
          </Button>
          {logOut}
        </div>
      </Gate>
    );
  }
  return <Loading />;
}
