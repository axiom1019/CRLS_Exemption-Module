import { useState } from 'react';
import { api, errorText, setToken } from '../api/client';
import { Centered, Field } from '../components/ui';

/**
 * Sign-in. govmail users who are signed in to Google never see this (they are recognised).
 * Everyone else enters their registered email and gets a 6-digit code.
 */
export function LoginPage(props: { googleEmail: string; denied: boolean; onSignedIn: () => void }) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    setErr('');
    try {
      await api('api_requestCode', { email });
      setStep('code');
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const verify = async () => {
    setBusy(true);
    setErr('');
    try {
      const r = await api('api_verifyCode', { email, code });
      setToken(r.token);
      props.onSignedIn();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Centered>
      <h1>Sign in</h1>
      <p className="lead">Record License to Sell, Exemption and No Objection certificates, print their QR codes, and upload the signed copies.</p>

      {props.denied && (
        <div className="notice">
          <b>{props.googleEmail}</b> isn't registered for this system. Ask the administrator to add you, or sign in below with the email address they registered.
        </div>
      )}
      {err && (
        <div className="form-err" role="alert">
          {err}
        </div>
      )}

      {step === 'email' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Field label="Your registered email" hint="If you're signed in to your dhsud.gov.ph Google account, you go straight in. Anyone else gets a 6-digit code by email.">
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <button className="btn primary block" disabled={busy || !email}>
            {busy ? 'Sending…' : 'Email me a sign-in code'}
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verify();
          }}
        >
          <div className="notice info">If {email} is registered, a 6-digit code is on its way. It works for 10 minutes.</div>
          <Field label="Sign-in code">
            <input
              type="text"
              className="code-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              required
              autoFocus
            />
          </Field>
          <button className="btn primary block" disabled={busy || code.length !== 6}>
            {busy ? 'Checking…' : 'Sign in'}
          </button>
          <div className="actions" style={{ marginTop: 10, justifyContent: 'space-between' }}>
            <button type="button" className="btn" onClick={() => (setStep('email'), setCode(''))}>
              Use another email
            </button>
            <button type="button" className="btn" onClick={() => void send()} disabled={busy}>
              Send a new code
            </button>
          </div>
        </form>
      )}

      <div className="login-foot">For DHSUD staff. To check a certificate, scan its QR code. You don't need to sign in for that.</div>
    </Centered>
  );
}
