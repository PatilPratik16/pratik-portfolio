/** Screenshot if provided, otherwise a colour-blocked placeholder inside a faux browser frame. */
export default function WorkVisual({ work, className = "" }) {
  const domain = work.url.replace(/^https?:\/\//, "");
  return (
    <div className={`card relative overflow-visible ${className}`}>
      <span aria-hidden="true" className="tape pointer-events-none -left-5 -top-3 z-10 hidden -rotate-[8deg] md:block" />
      <span aria-hidden="true" className="tape pointer-events-none -right-5 -top-3 z-10 hidden rotate-[6deg] md:block" />
      <div className="flex items-center gap-1.5 rounded-t-[0.6rem] border-b-[2.5px] border-ink bg-paper-2 px-3 py-2">
        <span className="h-3 w-3 rounded-full border-2 border-ink bg-pink" />
        <span className="h-3 w-3 rounded-full border-2 border-ink bg-yellow" />
        <span className="h-3 w-3 rounded-full border-2 border-ink bg-lime" />
        <span className="ml-3 truncate rounded-md border-2 border-ink bg-paper px-3 py-0.5 font-mono text-[11px] text-ink">
          {domain}
        </span>
      </div>
      <div className="overflow-hidden rounded-b-[0.6rem]">
        {work.image ? (
          <div className="bg-paper-2 p-2 sm:p-2.5">
            <div className="overflow-hidden rounded-md border-2 border-ink">
              <img
                src={work.image}
                alt={`${work.name} website screenshot`}
                loading="lazy"
                className="block aspect-[16/9] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </div>
          </div>
        ) : (
          <div className={`relative grid aspect-[16/9] place-items-center ${work.accent}`}>
            <div className="grid-bg absolute inset-0" />
            <div className="relative px-4 text-center">
              <p className="font-display text-[clamp(1.5rem,7vw,3rem)] font-black uppercase leading-none tracking-tight text-ink">{work.name}</p>
              <p className="mt-3">
                <span className="sticker bg-paper-2">
                  {work.country} · {work.year}
                </span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
