import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SchedulePrint from "./SchedulePrint";

export const metadata = { title: "Hamkke English | Weekly availability", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{locale:string}> }) {
  const { locale } = await params;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect(`/${locale}/portal/login`);
  const { data } = await db.from("profiles").select("role,status").eq("id", user.id).maybeSingle();
  if (data?.status !== "active" || !["teacher", "owner"].includes(data.role))
    redirect(`/${locale}/portal/login`);
  return <SchedulePrint teacherId={data.role === "teacher" ? user.id : null} />;
}
