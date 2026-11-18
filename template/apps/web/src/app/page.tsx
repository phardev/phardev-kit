import { redirect } from "next/navigation";

/** Public entry — send anonymous users to login. */
export default function HomePage() {
  redirect("/login");
}
