/** Runs schema.sql on an in-memory Postgres and checks who can do what. */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const OWNER = "pratikpatil886652@gmail.com";
let db;

/** Runs `sql` as a Supabase role, like the API does. */
const as = (role, email, sql, params) =>
  db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(email ? { email } : {})]);
    await tx.exec(`set local role ${role}`);
    return tx.query(sql, params);
  });
const owner = (sql, params) => as("authenticated", OWNER, sql, params);
const stranger = (sql, params) => as("authenticated", "someone@example.com", sql, params);
const visitor = (sql, params) => as("anon", null, sql, params);
const server = (sql, params) => as("service_role", null, sql, params);
const denied = (promise) => assert.rejects(promise, /permission denied/);

before(async () => {
  db = new PGlite();
  // The parts of Supabase the schema relies on, including its open default grants
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create function auth.jwt() returns jsonb language sql stable
      as $$ select current_setting('request.jwt.claims', true)::jsonb $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create publication supabase_realtime;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated, service_role;
    grant all on storage.objects to anon, authenticated, service_role;
  `);
  await db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  const attachments = await readFile(new URL("./reply-attachments.sql", import.meta.url), "utf8");
  await db.exec(attachments);
  await db.exec(attachments); // safe to run twice
  await server("insert into messages (name, email, subject, message) values ('Jane', 'jane@example.com', 'Collaboration', 'Hello THERE')");
});

test("visitors cannot touch anything", async () => {
  for (const table of ["messages", "replies", "contact_attempts"]) {
    await denied(visitor(`select * from ${table}`));
    await denied(visitor(`delete from ${table}`));
  }
  await denied(visitor("insert into messages (name, email, subject, message) values ('Eve', 'e@e.com', 'x', 'x')"));
  await denied(visitor("select is_inbox_owner()"));
  await denied(visitor("select register_contact_attempt('a', 5, 600)"));
  await denied(visitor("select save_reply(gen_random_uuid(), 'x')"));
  await denied(visitor("select save_reply(gen_random_uuid(), 'x', '[]')"));
});

test("another logged-in user sees and changes nothing", async () => {
  assert.equal((await stranger("select is_inbox_owner() as ok")).rows[0].ok, false);
  assert.equal((await stranger("select * from messages")).rows.length, 0);
  assert.equal((await stranger("select * from replies")).rows.length, 0);
  assert.equal((await stranger("update messages set read_at = now()")).affectedRows, 0);
  assert.equal((await stranger("delete from messages")).affectedRows, 0);
  await denied(stranger("select save_reply(gen_random_uuid(), 'x')"));
});

test("a login without an email is not the owner", async () => {
  assert.equal((await as("authenticated", null, "select is_inbox_owner() as ok")).rows[0].ok, false);
});

test("owner reads, searches, marks as read and archives, but cannot rewrite messages", async () => {
  assert.equal((await owner("select * from messages where search_text ilike '%hello there%'")).rows.length, 1);
  assert.equal((await owner("update messages set read_at = now(), archived_at = null")).affectedRows, 1);
  await denied(owner("update messages set email = 'x@example.com'"));
  await denied(owner("insert into replies (message_id, body) select id, 'x' from messages"));
  await denied(owner("select * from contact_attempts"));
});

test("saving a reply marks the message, and deleting the message removes both", async () => {
  const { id } = (await owner("select id from messages")).rows[0];
  await server("select save_reply($1, 'Hi Jane')", [id]);
  assert.ok((await owner("select replied_at from messages")).rows[0].replied_at);
  assert.equal((await owner("select * from replies")).rows.length, 1);
  assert.equal((await owner("delete from messages where id = $1", [id])).affectedRows, 1);
  assert.equal((await owner("select * from replies")).rows.length, 0);
});

test("a reply keeps its attachments; without any it stores an empty list", async () => {
  await server("insert into messages (name, email, subject, message) values ('Ann', 'ann@example.com', 'Hi', 'Hi')");
  const { id } = (await owner("select id from messages where name = 'Ann'")).rows[0];
  await server("select save_reply($1, 'plain')", [id]);
  await server("select save_reply($1, 'files', $2)", [id, JSON.stringify([{ name: "cv.pdf" }])]);
  await assert.rejects(server("select save_reply($1, 'bad', '{}')", [id]), /check constraint/);
  const { rows } = await owner("select body, attachments from replies order by body");
  assert.deepEqual(rows, [
    { body: "files", attachments: [{ name: "cv.pdf" }] },
    { body: "plain", attachments: [] },
  ]);
});

test("reply files: only the owner, only in that bucket, and the bucket is private", async () => {
  const add = "insert into storage.objects (bucket_id, name) values ($1, 'a')";
  const blocked = (promise) => assert.rejects(promise, /row-level security/);
  assert.equal((await db.query("select public from storage.buckets")).rows[0].public, false);
  await owner(add, ["reply-files"]);
  await blocked(owner(add, ["another-bucket"]));
  await blocked(stranger(add, ["reply-files"]));
  await blocked(visitor(add, ["reply-files"]));
  for (const who of [stranger, visitor]) {
    assert.equal((await who("select * from storage.objects")).rows.length, 0);
    assert.equal((await who("delete from storage.objects")).affectedRows, 0);
  }
  assert.equal((await owner("delete from storage.objects")).affectedRows, 1);
});

test("rate limit: per visitor, and it frees up after the window", async () => {
  const attempt = async (hash) =>
    (await server("select register_contact_attempt($1, 5, 600) as ok", [hash])).rows[0].ok;
  for (let i = 0; i < 5; i++) assert.equal(await attempt("a"), true);
  assert.equal(await attempt("a"), false);
  assert.equal(await attempt("b"), true);
  await db.exec("update contact_attempts set created_at = now() - interval '11 minutes' where ip_hash = 'a'");
  assert.equal(await attempt("a"), true);
});
