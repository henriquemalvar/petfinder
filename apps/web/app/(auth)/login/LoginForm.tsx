"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { clientDemoLogin, clientLogin } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Separator } from "@/components/ui/separator";
import { AuthCard } from "@/components/auth/AuthCard";
import { safeRedirect } from "@/lib/utils";

interface LoginFormProps {
  demoEnabled: boolean;
}

export function LoginForm({ demoEnabled }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const redirectParam = searchParams.get("redirect");
  const redirectTarget = safeRedirect(redirectParam);
  const registerHref = redirectParam
    ? `/register?redirect=${encodeURIComponent(redirectTarget)}`
    : "/register";

  async function runAuth(action: () => Promise<unknown>) {
    setLoading(true);
    try {
      await action();
      toast.success("Entrada realizada!");
      router.push(redirectTarget);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao entrar");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runAuth(() => clientLogin(email, password));
  }

  return (
    <AuthCard
      title="Entrar"
      description="Acesse sua conta PetFinder"
      footer={
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Não tem conta?{" "}
          <Link href={registerHref} className="font-medium text-primary hover:underline">
            Criar conta
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div>
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="mt-1 rounded-xl"
          />
        </div>
        <div>
          <Label htmlFor="password">Senha</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="mt-1 rounded-xl"
          />
        </div>
        <Button type="submit" size="lg" className="w-full rounded-xl" disabled={loading}>
          {loading ? "Entrando..." : "Entrar"}
        </Button>
      </form>
      <div className="mt-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">ou</span>
        <Separator className="flex-1" />
      </div>
      <div className="mt-4 space-y-3">
        <GoogleSignInButton redirect={redirectTarget} />
        {demoEnabled && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full rounded-xl"
            disabled={loading}
            onClick={() => void runAuth(clientDemoLogin)}
          >
            Entrar como visitante demo
          </Button>
        )}
      </div>
    </AuthCard>
  );
}
