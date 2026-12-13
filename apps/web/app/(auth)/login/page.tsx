import { Suspense } from "react";
import { demoCredentials } from "@/lib/demo-account";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const demoEnabled = Boolean(demoCredentials());

  return (
    <Suspense>
      <LoginForm demoEnabled={demoEnabled} />
    </Suspense>
  );
}
