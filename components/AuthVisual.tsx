import Photo from "./landing/Photo";

export default function AuthVisual() {
  return (
    <div className="relative hidden h-full flex-col border-l border-line bg-white p-10 lg:flex">
      <Photo k="ivy" w={1400} still className="min-h-0 flex-1" />
      <div className="mt-8 grid grid-cols-[1fr_auto] items-end gap-8">
        <p className="font-serif text-[34px] leading-[1.15]">
          «Язык выучивают не на уроке грамматики, а в <span className="italic text-cobalt">разговоре</span>»
        </p>
        <p className="pb-2 text-right text-[10.5px] uppercase leading-relaxed tracking-[.2em] text-mute">Christ Church<br />Oxford</p>
      </div>
    </div>
  );
}
