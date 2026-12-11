import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Field } from '../components/EventFilters';

const inputClass = 'w-full rounded-lg border border-ink/20 px-3 py-2.5 font-normal';

/** A decorative ticket for the sign-in screens. Hidden from screen readers. */
function SampleTicket() {
  return (
    <div aria-hidden className="stub relative hidden w-72 rotate-[-4deg] rounded-xl bg-white p-6 text-ink shadow-2xl lg:block">
      <span className="notch notch-a" style={{ background: 'var(--color-ink)', left: -12, top: 'auto', bottom: 56 }} />
      <span className="notch notch-b" style={{ background: 'var(--color-ink)', right: -12, left: 'auto', top: 'auto', bottom: 56 }} />
      <p className="text-sm font-semibold text-slate">Admit two</p>
      <p className="mt-1 font-display text-4xl font-extrabold leading-none">Friday, late show</p>
      <p className="mt-3 text-slate">Row F, seats 11 and 12</p>
      <div className="mt-10 border-t-2 border-dashed border-ink/15 pt-4">
        <p className="font-display text-xl font-bold">Doorlist</p>
      </div>
    </div>
  );
}

function AuthLayout(props: { title: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <main className="grid min-h-[calc(100vh-56px)] bg-ink lg:grid-cols-2">
      <div className="hidden items-center justify-center lg:flex">
        <SampleTicket />
      </div>
      <div className="flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8">
          <h1 className="mb-6 text-4xl font-extrabold">{props.title}</h1>
          {props.children}
          <p className="mt-6 text-slate">{props.footer}</p>
        </div>
      </div>
    </main>
  );
}

function useSubmit(action: () => Promise<void>) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await action();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
      setBusy(false);
    }
  }
  return { error, busy, onSubmit };
}

export function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, busy, onSubmit } = useSubmit(() => login(email, password));

  if (user) return <Navigate to="/" replace />;
  return (
    <AuthLayout title="Log in" footer={<>New here? <Link to="/register" className="font-semibold text-signal-dark underline">Create an account</Link></>}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Email"><input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} /></Field>
        <Field label="Password"><input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} /></Field>
        {error && <p role="alert" className="rounded-lg bg-signal/10 px-3 py-2 text-sm font-medium text-signal-dark">{error}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-lg bg-ink px-4 py-3 font-semibold text-white hover:bg-signal disabled:opacity-60">{busy ? 'Logging in...' : 'Log in'}</button>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, busy, onSubmit } = useSubmit(() => register(name, email, password));

  if (user) return <Navigate to="/" replace />;
  return (
    <AuthLayout title="Create your account" footer={<>Already have one? <Link to="/login" className="font-semibold text-signal-dark underline">Log in</Link></>}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Name"><input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></Field>
        <Field label="Email"><input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} /></Field>
        <Field label="Password (8 characters or more)"><input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} /></Field>
        {error && <p role="alert" className="rounded-lg bg-signal/10 px-3 py-2 text-sm font-medium text-signal-dark">{error}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-lg bg-ink px-4 py-3 font-semibold text-white hover:bg-signal disabled:opacity-60">{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
    </AuthLayout>
  );
}
