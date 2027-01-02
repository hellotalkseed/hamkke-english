import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

import OwnerMorning from "./OwnerMorning";

export default async function AdminHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/admin/login`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status, full_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "owner" || profile?.status !== "active") {
    redirect(`/${locale}/admin/teachers`);
  }

  const firstName =
    profile.full_name?.trim().split(/\s+/)[0] ||
    user.user_metadata?.full_name?.trim().split(/\s+/)[0] ||
    "Jesica";

  return <OwnerMorning firstName={firstName} initial={Date.now()} />;
}
