import GrammarList from "./GrammarList";
import { GRAMMAR } from "@/lib/grammar";
export const metadata = { title: "Справочник" };
export default function Page() {
  return <GrammarList topics={GRAMMAR.map(({ slug, title, level, summary }) => ({ slug, title, level, summary }))} />;
}
