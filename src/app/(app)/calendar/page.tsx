import { redirect } from "next/navigation";

import { routes } from "@/routes";

export default function CalendarPage() {
  redirect(routes.calendar("week"));
}
