import { redirect } from "next/navigation";

/** /admin on its own opens the dashboard instead of a "page not found". */
export default function AdminIndexPage() {
  redirect("/admin/dashboard");
}
