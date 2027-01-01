import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { Glyph } from "../../components/Dots";
import Holes from "../../components/Holes";
import { Field, Problem } from "../../components/ui";
import { EXPIRED, useSession } from "../../context/session";
import { api, useSubmit } from "../../utils/api";
import "./account.css";

const RESEND_SECONDS = 60;
const ROLES = [
  ["volunteer", "person", "I can help on the ground"],
  ["donor", "box", "I can give supplies or money"],
];

function Page({ title, lead, children }) {
  const disc = useRef();
  return (
    <div className="auth">
      <title>{`${title} · Crisis Nexus`}</title>
      <header>
        <Holes disc={disc} />
        <i className="auth-disc" ref={disc} />
        <div data-solid>
          <h1>{title}</h1>
          <p>{lead}</p>
        </div>
      </header>
      <div className="auth-form">{children}</div>
    </div>
  );
}

const NewPassword = ({ label, name }) => (
  <Field
    label={label}
    hint="At least 8 characters"
    type="password"
    name={name}
    minLength="8"
    maxLength="72"
    autoComplete="new-password"
    required
  />
);

function CodeField({ email, purpose }) {
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function resend() {
    setWait(RESEND_SECONDS);
    setProblem("");
    await api("/api/auth/send-code", { method: "POST", body: { email, purpose } }).catch(({ message }) => {
      setProblem(message);
      setWait(0);
    });
  }

  return (
    <div className="code">
      <Field
        label="Six-digit code"
        hint={`We sent it to ${email}. It works for 10 minutes.`}
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        title="The six digits from the email"
        maxLength="6"
        required
        autoFocus
      />
      {wait ? (
        <p>You can ask for a new code in {wait} seconds.</p>
      ) : (
        <button type="button" className="link" onClick={resend}>
          Send a new code
        </button>
      )}
      <Problem>{problem}</Problem>
    </div>
  );
}

export function Login() {
  const { signIn, signedIn, expired } = useSession();
  const { state } = useLocation();
  const { submit, busy, error } = useSubmit(async (body) => signIn(await api("/api/auth/login", { method: "POST", body })));

  if (signedIn) return <Navigate to={state?.from ?? "/dashboard"} replace />;

  return (
    <Page title="Sign in" lead={state?.reason ?? "Keep a seat at a training, give supplies and see what you’ve done so far."}>
      <form onSubmit={submit}>
        <Field label="Email" type="email" name="email" autoComplete="email" required />
        <Field label="Password" type="password" name="password" autoComplete="current-password" required />
        <Problem>{error ?? (expired && EXPIRED)}</Problem>
        <button className="key big" aria-disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p>
        <Link to="/forgot-password">Forgot your password?</Link>
      </p>
      <p>
        New here?{" "}
        <Link to="/register" state={state}>
          Create an account
        </Link>
      </p>
      <p>
        On the Crisis Nexus team? <Link to="/admin/dashboard">Use the team sign-in</Link>
      </p>
    </Page>
  );
}

export function Register() {
  const { signIn, signedIn } = useSession();
  const { state } = useLocation();
  const [details, setDetails] = useState(null);
  const [codeFor, setCodeFor] = useState("");
  const username = useRef();

  useEffect(() => {
    if (codeFor && !details) username.current.focus();
  }, [codeFor, details]);

  const ask = useSubmit(async (form) => {
    // The code still works after going back to fix a name, and a second one is refused for a minute.
    if (form.email !== codeFor)
      await api("/api/auth/send-code", { method: "POST", body: { email: form.email, purpose: "register" } });
    setDetails(form);
    setCodeFor(form.email);
  });
  const join = useSubmit(async ({ code }) =>
    signIn(await api("/api/auth/register", { method: "POST", body: { ...details, code } })),
  );

  if (signedIn) return <Navigate to={state?.from ?? "/dashboard"} replace />;

  return (
    <Page title="Create an account" lead="You can read everything without one. An account lets you take part.">
      {/* Both steps stay mounted, so going back keeps what was typed. */}
      <form onSubmit={ask.submit} hidden={Boolean(details)}>
        <fieldset className="choices roles">
          <legend>How do you want to help?</legend>
          {ROLES.map(([role, glyph, meaning], i) => (
            <label key={role}>
              <input type="radio" name="role" value={role} defaultChecked={!i} />
              <Glyph name={glyph} />
              <strong>{role}</strong>
              {meaning}
            </label>
          ))}
        </fieldset>
        <Field label="Username" ref={username} name="username" autoComplete="username" maxLength="30" required />
        <Field label="Email" type="email" name="email" autoComplete="email" required />
        <NewPassword label="Password" name="password" />
        <Problem>{ask.error}</Problem>
        <button className="key big" aria-disabled={ask.busy}>
          {ask.busy ? "Sending the code…" : "Email me a code"}
        </button>
      </form>
      {details ? (
        <form onSubmit={join.submit}>
          <CodeField email={details.email} purpose="register" />
          <Problem>{join.error}</Problem>
          <div className="keys">
            <button className="key big" aria-disabled={join.busy}>
              {join.busy ? "Creating…" : "Create account"}
            </button>
            <button type="button" className="key plain" onClick={() => setDetails(null)}>
              Change details
            </button>
          </div>
        </form>
      ) : (
        <p>
          Have an account?{" "}
          <Link to="/login" state={state}>
            Sign in
          </Link>
        </p>
      )}
    </Page>
  );
}

export function ResetPassword() {
  const [email, setEmail] = useState("");
  const [isSaved, setIsSaved] = useState(false);

  const ask = useSubmit(async (form) => {
    await api("/api/auth/send-code", { method: "POST", body: { email: form.email, purpose: "reset" } });
    setEmail(form.email);
  });
  const save = useSubmit(async ({ code, newPassword }) => {
    await api("/api/auth/reset-password", { method: "POST", body: { email, code, newPassword } });
    setIsSaved(true);
  });

  if (isSaved) return <Navigate to="/login" state={{ reason: "Your password is changed. Sign in with the new one." }} />;

  return (
    <Page title="Set a new password" lead="We’ll email you a code to check it’s you.">
      {email ? (
        <form onSubmit={save.submit}>
          <CodeField email={email} purpose="reset" />
          <NewPassword label="New password" name="newPassword" />
          <Problem>{save.error}</Problem>
          <button className="key big" aria-disabled={save.busy}>
            {save.busy ? "Saving…" : "Save password"}
          </button>
        </form>
      ) : (
        <form onSubmit={ask.submit}>
          <Field label="Email" type="email" name="email" autoComplete="email" required />
          <Problem>{ask.error}</Problem>
          <button className="key big" aria-disabled={ask.busy}>
            {ask.busy ? "Sending the code…" : "Email me a code"}
          </button>
        </form>
      )}
      <p>
        <Link to="/login">Back to sign in</Link>
      </p>
    </Page>
  );
}
