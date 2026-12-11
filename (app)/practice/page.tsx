import { getSession } from "@/lib/session";
import Practice from "./Practice";
export const metadata = { title: "ИИ-практика" };
export default async function Page() {
  const { profile } = await getSession();
  return <Practice enabled={!!process.env.ANTHROPIC_API_KEY} level={profile.level || "B1"} isAdmin={profile.role === "admin"} />;
}
