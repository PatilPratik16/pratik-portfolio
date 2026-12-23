import { TbExternalLink } from "react-icons/tb";
import CardStack from "../ui/CardStack";
import Tag from "../ui/Tag";
import WorkVisual from "../ui/WorkVisual";
import { clientWork } from "../../data/portfolio";

const domain = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Production client sites (the default tab of the Work section), shown as an auto-playing card stack. */
export default function ClientWork({ works = clientWork }) {
  return (
    <CardStack
      items={works}
      label="Production sites"
      noun="site"
      getKey={(w) => w.slug}
      getName={(w) => w.name}
      getAccent={(w) => w.accent}
      getStripMeta={(w, side) => (side === "above" ? domain(w.url) : `${w.country} · ${w.year}`)}
      renderOpen={({ item: w, index, dark, titleId }) => (
        <>
          <div className={index % 2 ? "lg:order-2" : ""}>
            <WorkVisual work={w} />
          </div>
          <div>
            <p className="flex flex-wrap items-center gap-2">
              <span className={`sticker ${dark ? "bg-blue text-white" : "bg-pink text-ink"}`}>
                ✦ PROJECT {String(index + 1).padStart(2, "0")}
              </span>
              <span className="sticker bg-paper-2">{w.client}</span>
              {w.status && <span className="sticker bg-lime">{w.status}</span>}
            </p>
            <h3
              id={titleId}
              className={`mt-4 font-display text-2xl font-black uppercase tracking-tight [overflow-wrap:anywhere] sm:text-4xl ${
                dark ? "text-on-inverse" : "text-ink"
              }`}
            >
              {w.name}
            </h3>
            <p className={`mt-2 font-mono text-xs uppercase ${dark ? "text-on-inverse/80" : "text-ink"}`}>{w.role}</p>
            <p className={`mt-5 leading-relaxed ${dark ? "text-on-inverse/80" : "text-ink-soft"}`}>{w.summary}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {w.stack.map((s) => (
                <Tag key={s} name={s} />
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href={w.url}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex items-center gap-2 rounded-lg border-[2.5px] border-ink bg-paper-2 px-5 py-2.5 font-mono text-sm font-bold uppercase text-ink shadow-brutal"
              >
                Visit live site <TbExternalLink />
              </a>
            </div>
          </div>
        </>
      )}
    />
  );
}
