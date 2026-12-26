# Private inbox setup

Do the steps in order. **Never paste a secret or private key into chat, code or git.** They belong only in `.env` (ignored by git) and in Netlify.

## 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor** > **New query**: paste all of [`supabase/schema.sql`](../supabase/schema.sql) and click **Run**. Run it once only. Then do the same with [`supabase/reply-attachments.sql`](../supabase/reply-attachments.sql), which adds files to replies.
3. **Authentication** > **Sign In / Providers**: keep **Email** on, and turn **off** "Allow new users to sign up".
4. **Authentication** > **Users** > **Add user**: use the inbox owner's email and a strong password (12+ characters), with **Auto Confirm User** ticked.
5. **Authentication** > **URL Configuration**:
   - **Site URL**: your live address, e.g. `https://your-site.netlify.app`
   - **Redirect URLs**: add `https://your-site.netlify.app/inbox` and `http://localhost:5173/inbox`
6. **Project Settings** > **API Keys**: copy the project URL, the **publishable** key and a **secret** key. On older projects they are called `anon` and `service_role`.

## 2. EmailJS

1. **Account** > **Security**: allow API requests from non-browser applications. **Don't** require the private key yet, or the live form stops working.
2. **Email Templates** > **Create New Template**, and paste [`emails/contact-reply.html`](../emails/contact-reply.html) into the code editor. Set:

   | Field | Value |
   |---|---|
   | Subject | `Re: {{subject}}` |
   | To Email | `{{to_email}}` |
   | From Name | `Pratik Patil` |
   | Reply To | `{{reply_to}}` |

   Files are sent as download links, because EmailJS only allows real attachments on paid plans. The links are part of this template: if you paste an older version, **replies go out without their files**.
3. The existing notification template stays as it is. Its **To Email** must be your own fixed address.

## 3. Variables

Copy `.env.example` to `.env` and fill it in, then add the same variables in Netlify under **Project configuration** > **Environment variables**.

| Variable | What it is | Mark as secret in Netlify? |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL | No |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (`anon`) key | No |
| `SUPABASE_SECRET_KEY` | Supabase secret (`service_role`) key; full database access | **Yes** |
| `INBOX_OWNER_EMAIL` | The only email allowed to reply. Must match the one in `schema.sql` | No |
| `EMAILJS_SERVICE_ID` | Connected Gmail service | No |
| `EMAILJS_TEMPLATE_ID` | Notification template (sent to you) | No |
| `EMAILJS_REPLY_TEMPLATE_ID` | Reply template (sent to visitors) | No |
| `EMAILJS_PUBLIC_KEY` | EmailJS > Account > General | No |
| `EMAILJS_PRIVATE_KEY` | EmailJS > Account > General | **Yes** |

## 4. Try it locally

1. Restart `npm run dev`.
2. Send a message from the contact form. You should get the email.
3. Open `http://localhost:5173/inbox`, log in, and reply. Use an address you own as the "visitor".

## Adding files to an inbox that already works

1. Run [`supabase/reply-attachments.sql`](../supabase/reply-attachments.sql) in the SQL Editor. It keeps your messages and can be run again safely.
2. In EmailJS, replace the content of your **reply** template with the new [`emails/contact-reply.html`](../emails/contact-reply.html).
3. Reply with a file to an address you own, and open the link in the email.

Up to 5 files of 10 MB each. Files are private; the emailed links work for 30 days for anyone who has them. Deleting a message deletes its files, and a paused Supabase project makes the links fail until it is resumed. The limits are in `src/lib/attachments.js`, and the size limit is also in the SQL file.

## 5. Go live

1. Add the variables in Netlify **before** deploying, then merge and let Netlify deploy.
2. Send a test message from the live site and check `/inbox`.
3. Only once that works:
   - EmailJS > **Account** > **Security**: require the private key. The old public IDs, still in the git history, then can't be used to send email on their own.
   - Delete the old `VITE_EMAILJS_*` variables from Netlify and `.env`.

## Troubleshooting

| Problem | Check |
|---|---|
| Form shows an error | Saving **and** emailing both failed. See Netlify > **Logs** > **Functions** > `contact` |
| Email arrives, but nothing in the inbox | `SUPABASE_SECRET_KEY`, or a paused Supabase project |
| Message in the inbox, but no email | The EmailJS variables, non-browser access, or the monthly quota |
| "This account can't open the inbox" | The email in `is_inbox_owner()` in the database |
| "File storage isn't set up yet" | `supabase/reply-attachments.sql` has not been run |
| "Could not upload" when replying | Your connection, or the storage is full |
| Reply arrives without its files | The EmailJS reply template is an older version |
| Replies fail | `EMAILJS_REPLY_TEMPLATE_ID` and `INBOX_OWNER_EMAIL` |
| No password reset email | Supabase's built-in mailer only sends a few per hour, and only to members of your Supabase team |
