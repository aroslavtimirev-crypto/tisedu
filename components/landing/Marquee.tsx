const PHRASES = ["Could you say that again?", "It's on the tip of my tongue", "Let's get down to business", "I've never been to Oxford", "Fair enough", "What would you do?", "I couldn't agree more", "Make yourself at home"];

export default function Marquee() {
  const row = [...PHRASES, ...PHRASES];
  return (
    <div className="overflow-hidden border-y border-line py-5" aria-hidden>
      <div className="flex w-max animate-marquee items-center gap-10 whitespace-nowrap font-serif text-[30px] italic text-ink/80">
        {row.map((p, i) => (
          <span key={i} className="flex items-center gap-10">{p}<span className="text-[14px] not-italic text-cobalt">✦</span></span>
        ))}
      </div>
    </div>
  );
}
