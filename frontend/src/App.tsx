import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SessionState } from '@shared/api';
import { Menu, X } from 'lucide-react';
import list from 'react-useanimations/lib/list';
import logOut from 'react-useanimations/lib/logOut';
import settings from 'react-useanimations/lib/settings';
import users from 'react-useanimations/lib/users';
import { APP_NAME, ROLE_LABELS } from '@shared/constants';
import { api, errorText, setToken, setUnauthenticatedHandler } from './api/client';
import seal from './assets/seal.png';
import { AnimatedIcon, type AnimatedIconData } from './components/AnimatedIcon';
import { Centered, Loading } from './components/ui';
import { CertificatesPage } from './pages/CertificatesPage';
import { LoginPage } from './pages/LoginPage';
import { PeoplePage } from './pages/PeoplePage';
import { SettingsPage } from './pages/SettingsPage';
import { Session, type SessionCtx } from './session';

type Page = 'records' | 'people' | 'settings';

export function App() {
  const [state, setState] = useState<SessionState | null>(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState<Page>('records');
  const [menuOpen, setMenuOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setState(await api('api_session'));
      setError('');
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    setUnauthenticatedHandler(() => {
      setToken(null);
      void load();
    });
    void load();
  }, [load]);

  const ctx = useMemo<SessionCtx | null>(() => {
    if (!state?.me || !state.settings) return null;
    const roles = new Set<string>(state.me.user.roles);
    return { me: state.me, settings: state.settings, environment: state.environment, refresh: () => void load(), has: (...r: string[]) => r.some((x) => roles.has(x)) };
  }, [state, load]);

  if (error) return <Loading error={error} />;
  if (!state) return <Loading />;
  if (!state.initialized) {
    return (
      <Centered>
        <h1>Not set up yet</h1>
        <p className="muted">The system owner needs to run setupDatabase once in the Apps Script editor. The README explains how.</p>
      </Centered>
    );
  }
  if (!state.me) return <LoginPage googleEmail={state.googleEmail} denied={state.denied} onSignedIn={load} />;
  if (!ctx) return <Loading />;

  const { me } = ctx;
  const admin = ctx.has('ADMIN');
  const sections: [Page, string, boolean][] = [
    ['records', 'Certificates', true],
    ['people', 'People', admin],
    ['settings', 'Settings and log', admin],
  ];
  const visible = sections.filter((n) => n[2]);
  const current = visible.some((n) => n[0] === page) ? page : 'records';

  const go = (k: Page) => {
    setPage(k);
    setMenuOpen(false);
  };
  const signOut = async () => {
    try {
      await api('api_signOut');
    } catch {
      /* signed out on this browser either way */
    } finally {
      setToken(null);
      setPage('records');
      setMenuOpen(false);
      void load();
    }
  };
  const initials = me.user.fullName
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const roleLine = me.user.roles.map((r) => ROLE_LABELS[r]).join(', ');

  const nav = (
    <nav aria-label="Main" className="side-nav">
      {visible.map(([k, label]) => (
        <button key={k} className={current === k ? 'nav-item nav-active' : 'nav-item'} aria-current={current === k ? 'page' : undefined} onClick={() => go(k)}>
          <AnimatedIcon animation={NAV_ICONS[k]} size={18} />
          <span className="nav-label">{label}</span>
        </button>
      ))}
    </nav>
  );
  const signOutLink = (
    <div className="side-foot">
      <button className="nav-item small" onClick={() => void signOut()}>
        <AnimatedIcon animation={logOut} size={16} />
        Sign out
      </button>
    </div>
  );

  return (
    <Session.Provider value={ctx}>
      <div className="shell">
        {state.environment !== 'production' && <div className="env">{state.environment.toUpperCase()}: test copy. Records here are not official.</div>}
        <div className="shell-body">
          <aside className="sidebar">
            <Brand />
            <div className="brand-rule" aria-hidden />
            {nav}
            {signOutLink}
          </aside>

          {menuOpen && (
            <div className="drawer" role="dialog" aria-modal="true" aria-label="Navigation">
              <div className="drawer-scrim" onClick={() => setMenuOpen(false)} />
              <aside className="sidebar open">
                <div className="drawer-head">
                  <Brand />
                  <button className="icon-btn" onClick={() => setMenuOpen(false)} aria-label="Close navigation">
                    <X size={20} aria-hidden />
                  </button>
                </div>
                <div className="brand-rule" aria-hidden />
                {nav}
                {signOutLink}
              </aside>
            </div>
          )}

          <div className="content">
            <header className="appbar">
              <button className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
                <Menu size={20} aria-hidden />
              </button>
              <p className="today">{todayLabel()}</p>
              <div className="who">
                <div className="who-text">
                  <b>{me.user.fullName}</b>
                  <span>{roleLine}</span>
                </div>
                <div className="avatar" title={me.user.email} aria-label={`Signed in as ${me.user.email}`}>
                  {initials}
                </div>
              </div>
            </header>
            <main>
              <div className="main-inner">
                {current === 'records' && <CertificatesPage />}
                {current === 'people' && <PeoplePage />}
                {current === 'settings' && <SettingsPage />}
              </div>
            </main>
          </div>
        </div>
      </div>
    </Session.Provider>
  );
}

const NAV_ICONS: Record<Page, AnimatedIconData> = {
  records: list,
  people: users,
  settings: settings,
};

const todayLabel = () =>
  new Intl.DateTimeFormat('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' }).format(new Date());

function Brand() {
  return (
    <div className="side-brand">
      <img src={seal} alt="" />
      <span>{APP_NAME}</span>
    </div>
  );
}
