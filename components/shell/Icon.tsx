import {
  BarChart3, BookOpen, Blocks, CalendarDays, CircleHelp, DoorOpen, GraduationCap, Home, Library, MessageCircle, Presentation, Sparkles, Type, Users, Wallet,
  type LucideIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  home: Home, class: Presentation, calendar: CalendarDays, book: BookOpen, grade: GraduationCap, words: Type, spark: Sparkles,
  library: Library, users: Users, door: DoorOpen, chat: MessageCircle, chart: BarChart3, wallet: Wallet, help: CircleHelp, builder: Blocks,
};

export default function Icon({ name, className }: { name: string; className?: string }) {
  const C = MAP[name] || Home;
  return <C className={className} strokeWidth={1.8} />;
}
