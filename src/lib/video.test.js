/**
 * Tests for the intro-video URL helpers. Run with: npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  embedUrl,
  fallbackPosterUrl,
  formatTime,
  normalizeChapters,
  parseVideoUrl,
  posterUrl,
  preconnectOrigins,
  providerName,
  readDeepLink,
  toSeconds,
  watchUrl,
  withVideoParams,
} from "./video.js";

const ID = "dQw4w9WgXcQ";
const yt = (startSeconds = 0) => ({ provider: "youtube", id: ID, startSeconds });
const NONE = { provider: null, id: null, startSeconds: 0 };

test("toSeconds handles clock strings, plain numbers and YouTube-style durations", () => {
  assert.equal(toSeconds("1:30"), 90);
  assert.equal(toSeconds("1:02:03"), 3723);
  assert.equal(toSeconds("0:00"), 0);
  assert.equal(toSeconds("90"), 90);
  assert.equal(toSeconds(90), 90);
  assert.equal(toSeconds(90.7), 90);
  assert.equal(toSeconds("1m30s"), 90);
  assert.equal(toSeconds("90s"), 90);
  assert.equal(toSeconds("2m"), 120);
  assert.equal(toSeconds("1h2m3s"), 3723);
  assert.equal(toSeconds(" 1:30 "), 90);
});

test("toSeconds returns 0 for garbage", () => {
  for (const v of ["", "abc", "1:2:3:4", "-5", -5, NaN, Infinity, null, undefined, {}, [], "1:999"]) {
    assert.equal(toSeconds(v), 0, `input ${String(v)}`);
  }
});

test("formatTime", () => {
  assert.equal(formatTime(90), "1:30");
  assert.equal(formatTime("0:05"), "0:05");
  assert.equal(formatTime(3723), "1:02:03");
});

test("parses every YouTube URL form", () => {
  const forms = [
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}`,
    `youtube.com/watch?v=${ID}`,
    `www.youtube.com/watch?v=${ID}`,
    `//www.youtube.com/watch?v=${ID}`,
    `http://www.youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}`,
    `youtu.be/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/live/${ID}`,
    `https://www.youtube.com/v/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `https://www.youtube.com/watch?v=${ID}&list=PL1234567890&index=2`,
    `https://www.youtube.com/watch?list=PL1234567890&v=${ID}`,
    `https://youtu.be/${ID}?si=AbCdEfGh12345`,
    `https://www.youtube.com/shorts/${ID}?feature=share`,
    `  https://youtu.be/${ID}  `,
  ];
  for (const url of forms) assert.deepEqual(parseVideoUrl(url), yt(0), url);
});

test("parses YouTube start times", () => {
  assert.equal(parseVideoUrl(`https://youtu.be/${ID}?t=90`).startSeconds, 90);
  assert.equal(parseVideoUrl(`https://youtu.be/${ID}?t=90s`).startSeconds, 90);
  assert.equal(parseVideoUrl(`https://www.youtube.com/watch?v=${ID}&t=1m30s`).startSeconds, 90);
  assert.equal(parseVideoUrl(`https://www.youtube.com/embed/${ID}?start=90`).startSeconds, 90);
  assert.equal(parseVideoUrl(`https://www.youtube.com/watch?v=${ID}#t=45`).startSeconds, 45);
  assert.equal(parseVideoUrl(`https://youtu.be/${ID}?si=xyz&t=1h1s`).startSeconds, 3601);
  assert.equal(parseVideoUrl(`https://youtu.be/${ID}?t=nonsense`).startSeconds, 0);
});

test("rejects invalid YouTube IDs", () => {
  for (const url of [
    "https://youtu.be/short",
    `https://youtu.be/${ID}X`,
    "https://youtu.be/dQw4w9WgXc!",
    "https://www.youtube.com/watch?v=",
    "https://www.youtube.com/watch",
    "https://www.youtube.com/",
    "https://www.youtube.com/channel/UC1234567890",
    `https://www.youtube.com/playlist?list=${ID}`,
    "https://youtu.be/",
  ]) {
    assert.deepEqual(parseVideoUrl(url), NONE, url);
  }
});

test("parses Vimeo URLs, unlisted hashes and start times", () => {
  assert.deepEqual(parseVideoUrl("https://vimeo.com/123456789"), { provider: "vimeo", id: "123456789", startSeconds: 0 });
  assert.deepEqual(parseVideoUrl("vimeo.com/123456789"), { provider: "vimeo", id: "123456789", startSeconds: 0 });
  assert.deepEqual(parseVideoUrl("https://vimeo.com/123456789/abcdef1234"), {
    provider: "vimeo",
    id: "123456789",
    startSeconds: 0,
    h: "abcdef1234",
  });
  assert.deepEqual(parseVideoUrl("https://player.vimeo.com/video/123456789"), {
    provider: "vimeo",
    id: "123456789",
    startSeconds: 0,
  });
  assert.deepEqual(parseVideoUrl("https://player.vimeo.com/video/123456789?h=abcdef1234&badge=0"), {
    provider: "vimeo",
    id: "123456789",
    startSeconds: 0,
    h: "abcdef1234",
  });
  assert.equal(parseVideoUrl("https://vimeo.com/channels/staffpicks/123456789").id, "123456789");
  assert.equal(parseVideoUrl("https://vimeo.com/123456789#t=1m30s").startSeconds, 90);
  assert.equal(parseVideoUrl("https://vimeo.com/123456789#t=90s").startSeconds, 90);
});

test("rejects invalid Vimeo URLs", () => {
  for (const url of ["https://vimeo.com/", "https://vimeo.com/user/abc", "https://player.vimeo.com/video/abc", "https://player.vimeo.com/"]) {
    assert.deepEqual(parseVideoUrl(url), NONE, url);
  }
});

test("parses self-hosted video files, including query strings", () => {
  for (const url of [
    "/video/intro.mp4",
    "video/intro.webm",
    "/video/intro.MOV",
    "https://cdn.example.com/intro.mp4",
    "/video/intro.mp4?v=2",
    "https://cdn.example.com/intro.webm?token=abc#x",
  ]) {
    assert.deepEqual(parseVideoUrl(url), { provider: "file", id: url, startSeconds: 0 }, url);
  }
  assert.equal(parseVideoUrl("/video/intro.mp4#t=30").startSeconds, 30);
});

test("returns { provider: null } for empty, garbage and non-video input, and never throws", () => {
  for (const v of [
    "",
    "   ",
    null,
    undefined,
    42,
    {},
    [],
    "not a url",
    "https://",
    "http://[::1",
    "https://example.com/watch?v=dQw4w9WgXcQ",
    "https://notyoutube.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ",
    "/video/intro.mp4.txt",
    "/video/intro.avi",
    "javascript:alert(1)//.mp4",
    "data:video/mp4;base64,AAAA.mp4",
    "ftp://youtube.com/watch?v=dQw4w9WgXcQ",
  ]) {
    assert.doesNotThrow(() => parseVideoUrl(v));
    assert.equal(parseVideoUrl(v).provider, null, String(v));
  }
});

test("embedUrl builds the privacy-enhanced YouTube embed", () => {
  assert.equal(
    embedUrl(yt()),
    `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0&playsinline=1&modestbranding=1&start=0`
  );
  assert.equal(
    embedUrl(yt(30)),
    `https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0&playsinline=1&modestbranding=1&start=30`
  );
  assert.match(embedUrl(yt(30), { start: "1:30" }), /&start=90$/);
  assert.match(embedUrl(yt(30), { start: 0 }), /&start=0$/);
});

test("embedUrl builds the Vimeo embed with DNT, hash and start fragment", () => {
  assert.equal(
    embedUrl(parseVideoUrl("https://vimeo.com/123456789")),
    "https://player.vimeo.com/video/123456789?autoplay=1&dnt=1&title=0&byline=0&portrait=0#t=0s"
  );
  assert.equal(
    embedUrl(parseVideoUrl("https://vimeo.com/123456789/abcdef1234"), { start: 90 }),
    "https://player.vimeo.com/video/123456789?autoplay=1&dnt=1&title=0&byline=0&portrait=0&h=abcdef1234#t=90s"
  );
});

test("embedUrl for files and invalid input", () => {
  assert.equal(embedUrl(parseVideoUrl("/video/intro.mp4")), "/video/intro.mp4");
  assert.equal(embedUrl(NONE), null);
  assert.equal(embedUrl(null), null);
  assert.equal(embedUrl(undefined), null);
});

test("posterUrl prefers the custom poster, then YouTube's thumbnail", () => {
  assert.equal(posterUrl(yt(), "/video/poster.jpg"), "/video/poster.jpg");
  assert.equal(posterUrl(yt(), ""), `https://i.ytimg.com/vi/${ID}/maxresdefault.jpg`);
  assert.equal(posterUrl(yt()), `https://i.ytimg.com/vi/${ID}/maxresdefault.jpg`);
  assert.equal(posterUrl(parseVideoUrl("https://vimeo.com/123456789"), ""), null);
  assert.equal(posterUrl(parseVideoUrl("/video/intro.mp4"), "/video/poster.jpg"), "/video/poster.jpg");
  assert.equal(posterUrl(parseVideoUrl("/video/intro.mp4")), null);
  assert.equal(posterUrl(null), null);
  assert.equal(fallbackPosterUrl(yt()), `https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
  assert.equal(fallbackPosterUrl(NONE), null);
});

test("watchUrl, providerName and preconnectOrigins", () => {
  assert.equal(watchUrl(yt()), `https://www.youtube.com/watch?v=${ID}`);
  assert.equal(watchUrl(yt(), { start: 90 }), `https://www.youtube.com/watch?v=${ID}&t=90s`);
  assert.equal(watchUrl(parseVideoUrl("https://vimeo.com/123456789/abcdef1234"), { start: 5 }), "https://vimeo.com/123456789/abcdef1234#t=5s");
  assert.equal(watchUrl(parseVideoUrl("/video/intro.mp4")), null);
  assert.equal(providerName(yt()), "YouTube");
  assert.equal(providerName(parseVideoUrl("https://vimeo.com/1")), "Vimeo");
  assert.equal(providerName(NONE), null);
  assert.deepEqual(preconnectOrigins(yt()), ["https://www.youtube-nocookie.com", "https://i.ytimg.com"]);
  assert.deepEqual(preconnectOrigins(parseVideoUrl("https://vimeo.com/1")), ["https://player.vimeo.com", "https://i.vimeocdn.com"]);
  assert.deepEqual(preconnectOrigins(parseVideoUrl("/a.mp4")), []);
});

test("deep link helpers read and write ?video=1&t=", () => {
  assert.deepEqual(readDeepLink("?video=1&t=90"), { video: true, t: 90 });
  assert.deepEqual(readDeepLink("?video=1"), { video: true, t: 0 });
  assert.deepEqual(readDeepLink("?video=0"), { video: false, t: 0 });
  assert.deepEqual(readDeepLink(""), { video: false, t: 0 });
  assert.deepEqual(readDeepLink(undefined), { video: false, t: 0 });

  const base = "https://example.com/?ref=x#about";
  assert.equal(withVideoParams(base, { open: true }), "https://example.com/?ref=x&video=1#about");
  assert.equal(withVideoParams(base, { open: true, t: 90 }), "https://example.com/?ref=x&video=1&t=90#about");
  assert.equal(withVideoParams("https://example.com/?video=1&t=90&ref=x", { open: false }), "https://example.com/?ref=x");
  assert.equal(withVideoParams("https://example.com/?video=1", { open: false }), "https://example.com/");
  assert.equal(withVideoParams("not a url", { open: true }), "not a url");
});

test("normalizeChapters keeps complete entries and formats their times", () => {
  assert.deepEqual(
    normalizeChapters([
      { time: "0:00", label: "Where it started" },
      { time: "0:40", label: "First lines of code" },
      { time: 90, label: "Shipping" },
      { time: "", label: "No time" },
      { time: "1:00" },
      null,
    ]),
    [
      { start: 0, time: "0:00", label: "Where it started" },
      { start: 40, time: "0:40", label: "First lines of code" },
      { start: 90, time: "1:30", label: "Shipping" },
    ]
  );
  assert.deepEqual(normalizeChapters(undefined), []);
});
