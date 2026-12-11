import { getSession } from "@/lib/session";
import ProfileForms from "./ProfileForms";

export const metadata = { title: "Профиль" };

export default async function Page() {
  const { profile, user } = await getSession();
  return <ProfileForms profile={profile} email={user.email || ""} bot={process.env.TELEGRAM_BOT_USERNAME || null} />;
}
