import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { verifySignedSession } from "@/lib/scoped-session";

// Tokens are opaque: the backend validates the signature, expiry and account.
export function useAuthRedirect() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const checkAuth = async () => {
      try {
        await verifySignedSession({
          baseUrl: process.env.NEXT_PUBLIC_API_URL || "",
          storage: localStorage,
          signal: controller.signal,
          onSessionExpired: () => { if (!controller.signal.aborted) router.replace("/auth/login"); },
        });
        if (!controller.signal.aborted) setLoading(false);
      } catch {
        // Do not expose any token or user response in logs. Protected content
        // stays hidden until the server verifies the session.
        if (!controller.signal.aborted) router.replace("/auth/login");
      }
    };
    checkAuth();
    return () => controller.abort();
  }, [router]);

  return loading;
}
