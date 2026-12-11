import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Onboarding from "./Onboarding";

export const metadata = { title: "Знакомство" };

export default async function Page() {
  const { profile } = await getSession();
  if (profile.onboarded || profile.role !== "student") redirect("/dashboard");
  return <Onboarding name={profile.full_name.split(" ")[0] || "друг"} />;
}
