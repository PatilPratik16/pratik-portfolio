import { Link } from "react-router-dom";
import useDocumentTitle from "../hooks/useDocumentTitle";

export default function NotFound() {
  useDocumentTitle("Page not found");
  return (
    <section className="grid min-h-[80vh] place-items-center overflow-hidden pt-16 text-center">
      <div className="container-x">
        <p>
          <span className="sticker bg-pink">Error 404</span>
        </p>
        <div className="relative mt-4 inline-block">
          <h1 className="text-gradient highlight-lime font-display text-[clamp(4rem,18vw,12rem)] font-black leading-none tracking-tight text-ink">
            404
          </h1>
          <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-2 hidden rotate-6 sm:block">
            <span className="brutal-sm inline-block rounded-md bg-yellow px-3 py-1 font-hand text-2xl text-ink">
              page not found :(
            </span>
          </span>
        </div>
        <p className="mt-4 text-lg text-ink-soft">This page wandered off. Let&apos;s get you back on track.</p>
        <Link
          to="/"
          className="press mt-10 inline-flex rounded-lg border-[2.5px] border-ink bg-lime px-6 py-3 font-mono text-sm font-bold uppercase tracking-wide text-ink shadow-brutal"
        >
          Back home
        </Link>
      </div>
    </section>
  );
}
