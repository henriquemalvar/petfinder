"use client";

import { useCallback, useEffect, useRef } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { clientGoogleLogin } from "@/lib/client-api";
import { safeRedirect } from "@/lib/utils";

interface GoogleCredentialResponse {
  credential: string;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: { theme?: string; size?: string; width?: number; text?: string }
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  redirect?: string;
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

export function GoogleSignInButton({ redirect }: GoogleSignInButtonProps) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const buttonRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  const handleCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      try {
        await clientGoogleLogin(response.credential);
        toast.success("Entrada realizada!");
        router.push(safeRedirect(redirect));
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Erro ao entrar com Google");
      }
    },
    [redirect, router],
  );

  const callbackRef = useRef(handleCredential);
  useEffect(() => {
    callbackRef.current = handleCredential;
  }, [handleCredential]);

  const renderGoogleButton = useCallback(() => {
    const googleId = window.google?.accounts?.id;
    if (!GOOGLE_CLIENT_ID || !googleId || !buttonRef.current) return;
    if (!initializedRef.current) {
      googleId.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          void callbackRef.current(response);
        },
      });
      initializedRef.current = true;
    }
    const measuredWidth = buttonRef.current.parentElement?.clientWidth || 328;
    const buttonWidth = Math.max(220, Math.min(measuredWidth, 328));
    buttonRef.current.innerHTML = "";
    googleId.renderButton(buttonRef.current, {
      theme: resolvedTheme === "dark" ? "filled_black" : "outline",
      size: "large",
      width: buttonWidth,
      text: "continue_with",
    });
  }, [resolvedTheme]);

  useEffect(() => {
    if (window.google?.accounts?.id) renderGoogleButton();
  }, [renderGoogleButton]);

  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={renderGoogleButton}
      />
      <div ref={buttonRef} className="flex w-full justify-center overflow-hidden" />
    </>
  );
}
