"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="page-container flex min-h-[65vh] flex-col items-center justify-center py-16 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
        <AlertTriangle className="h-8 w-8" />
      </div>
      <h1 className="text-3xl font-bold md:text-4xl">Algo deu errado</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Não foi possível carregar esta página agora. Tente novamente em instantes.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={reset} className="rounded-xl">
          Tentar novamente
        </Button>
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/">Voltar ao início</Link>
        </Button>
      </div>
    </div>
  );
}
