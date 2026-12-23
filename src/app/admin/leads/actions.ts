"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/staff";

export async function markLead(form: FormData) {
  const { supabase } = await requireStaff();
  await supabase.from("leads").update({ done: form.get("done") === "1" }).eq("id", String(form.get("id")));
  revalidatePath("/admin/leads");
}
