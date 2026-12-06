import { redirect } from "next/navigation";
import { HOME_PATH } from "@/lib/auth/redirects";

// Anonymous visitors are redirected to /login by proxy.ts before reaching this page.
export default function RootPage() {
  redirect(HOME_PATH);
}
