import { useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { authClient, PROVIDER } from "../../lib/auth.ts";
import { sessionQuery } from "./queries.ts";

// Single sign-on when the provider is set up (always in production). In development without one, a 6-digit code:
// it's printed in the dev server's console, with a link that fills this form in.

export function LoginPage({ error }: { error?: string | undefined }) {
  const { data } = useSuspenseQuery(sessionQuery);
  const { sso, emailCode } = data.signIn;
  return (
    <main className="mx-auto max-w-sm space-y-6 pt-8">
      <h1 className="font-semibold text-xl">Sign in</h1>
      {error && <p className="text-destructive text-sm">Signing in didn't work ({error}). Try again.</p>}
      {sso && (
        <Button
          className="w-full"
          onClick={() => authClient.signIn.social({ provider: PROVIDER, callbackURL: "/", errorCallbackURL: "/login" })}
        >
          Sign in with {sso.name}
        </Button>
      )}
      {emailCode && <EmailCode />}
      {!sso && !emailCode && <p className="text-muted-foreground">Sign-in isn't set up on this server.</p>}
    </main>
  );
}

function EmailCode() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(step: () => Promise<{ error: { message?: string | undefined } | null }>, done: () => void) {
    setBusy(true);
    setProblem(null);
    const { error } = await step();
    setBusy(false);
    if (error) setProblem(error.message ?? "Something went wrong.");
    else done();
  }

  const signIn = (address: string, otp: string) =>
    run(
      () => authClient.signIn.emailOtp({ email: address, otp }),
      // a full load, so every query starts fresh as the new person
      () => {
        window.location.href = "/";
      },
    );

  // the link from the console carries email and code in the fragment, which never reaches a server
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, on arrival
  useEffect(() => {
    const p = new URLSearchParams(window.location.hash.slice(1));
    const e = p.get("email");
    const c = p.get("code");
    if (e && c) {
      window.history.replaceState(null, "", window.location.pathname);
      setEmail(e);
      setCode(c);
      setSent(true);
      void signIn(e, c);
    }
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!sent)
      void run(
        () => authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" }),
        () => setSent(true),
      );
    else void signIn(email, code);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-muted-foreground text-sm">
        Development: no single sign-on is set up, so sign in with a code. It appears in the dev server's console.
      </p>
      <Input
        type="email"
        required
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setSent(false);
        }}
        placeholder="Email"
        aria-label="Email"
        autoComplete="email"
      />
      {sent && (
        <Input
          inputMode="numeric"
          pattern="[0-9]{6}"
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="6-digit code"
          aria-label="Code"
          autoComplete="one-time-code"
        />
      )}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy}>
          {sent ? "Sign in" : "Send code"}
        </Button>
        {sent && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => void navigate({ to: "/login" }).then(() => setSent(false))}
          >
            Use another email
          </Button>
        )}
      </div>
      {problem && <p className="text-destructive text-sm">{problem}</p>}
    </form>
  );
}
