import Link from "next/link";
import { PawPrint } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="page-container flex min-h-[65vh] flex-col items-center justify-center py-16 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <PawPrint className="h-8 w-8" />
      </div>
      <h1 className="text-3xl font-bold md:text-4xl">Página não encontrada</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Este anúncio pode ter sido removido ou o endereço digitado não existe.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild className="rounded-xl">
          <Link href="/find-pets">Explorar pets</Link>
        </Button>
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/">Voltar ao início</Link>
        </Button>
      </div>
    </div>
  );
}
