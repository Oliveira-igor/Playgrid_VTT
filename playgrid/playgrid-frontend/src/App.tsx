import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import MapViewPage from './pages/MapView/MapView';
import CampaignMapsPage from './pages/CampaignMaps/CampaignMaps';
import CharactersPage from './pages/Characters/Characters';
import { useBundledAssetUrl } from './hooks/useBundledAssetUrl';
import {
  ApiError,
  acceptInvite,
  createCampaign,
  createCampaignInvite,
  getCampaigns,
  getInvitePreview,
  getProfile,
  login,
  register,
  revokeCampaignInvite,
} from './api';
import type { Campaign, CampaignDashboard, Profile } from './api';
import './App.scss';

const TOKEN_KEY = 'playgrid_access_token';

function BrandLogo({ className = '' }: { className?: string }) {
  return (
    <Link aria-label="Playgrid" className={`brand ${className}`} to="/">
      <img alt="Playgrid" className="brand-logo" src="/playgrid-logo.png" />
    </Link>
  );
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getSafeRedirect(search: string): string {
  const redirect = new URLSearchParams(search).get('redirect');
  if (!redirect?.startsWith('/') || redirect.startsWith('//')) {
    return '/dashboard';
  }
  const target = new URL(redirect, window.location.origin);
  return target.origin === window.location.origin
    ? `${target.pathname}${target.search}${target.hash}`
    : '/dashboard';
}

function getPostLoginPath(search: string): string {
  const params = new URLSearchParams(search);
  if (params.has('redirect')) return getSafeRedirect(search);

  const intent = params.get('intent');
  return intent === 'gm' || intent === 'player'
    ? `/dashboard?intent=${intent}`
    : '/dashboard';
}

function getCampaignId(campaign: Campaign): string {
  return campaign.id ?? campaign._id ?? '';
}

function FantasyArtwork() {
  return (
    <section className="login-art" aria-label="Bem-vindo ao Playgrid">
      <BrandLogo className="brand-light" />
      <img
        alt=""
        aria-hidden="true"
        className="fantasy-background"
        src="/fantasy-rpg-landscape.svg"
      />
      <div className="art-copy">
        <span className="eyebrow">SEU PRÓXIMO MUNDO COMEÇA AQUI</span>
        <h1>
          A mesa está
          <br />
          <em>esperando.</em>
        </h1>
        <p>Reúna seu grupo, prepare o cenário e deixe a aventura acontecer.</p>
      </div>
      <div className="art-footer">
        <span>FEITO PARA HISTÓRIAS EXTRAORDINÁRIAS</span>
        <span className="art-footer-line" />
        <span>01 — 20</span>
      </div>
    </section>
  );
}

function LandingPage() {
  return (
    <main className="login-shell landing-shell">
      <FantasyArtwork />
      <section className="landing-panel">
        <BrandLogo className="mobile-brand" />
        <div className="landing-content">
          <span className="eyebrow">SUA PRÓXIMA AVENTURA</span>
          <h2>Como quer jogar?</h2>
          <p>
            A escolha só direciona os próximos passos. Você terá uma única conta
            para todas as suas campanhas.
          </p>
          <div className="landing-options">
            <article className="landing-option">
              <span aria-hidden="true">✦</span>
              <h3>Preparar uma mesa</h3>
              <p>Crie sua campanha e convide seu grupo.</p>
              <Link
                className="button button-primary"
                to="/register?intent=gm"
              >
                Quero ser Mestre
              </Link>
              <Link className="landing-login-link" to="/login?intent=gm">
                Já tenho conta
              </Link>
            </article>
            <article className="landing-option">
              <span aria-hidden="true">◈</span>
              <h3>Entrar numa aventura</h3>
              <p>Aceite um convite e escolha seu personagem.</p>
              <Link
                className="button button-secondary"
                to="/register?intent=player"
              >
                Quero ser Jogador
              </Link>
              <Link className="landing-login-link" to="/login?intent=player">
                Já tenho conta
              </Link>
            </article>
          </div>
        </div>
        <p className="panel-legal">© 2026 PLAYGRID · SUA MESA, SUAS REGRAS</p>
      </section>
    </main>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state;
  const registeredUsername =
    typeof state === 'object' &&
    state !== null &&
    'registeredUsername' in state &&
    typeof state.registeredUsername === 'string'
      ? state.registeredUsername
      : '';
  const [username, setUsername] = useState(registeredUsername);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const result = await login(username.trim(), password);
      localStorage.setItem(TOKEN_KEY, result.access_token);
      navigate(getPostLoginPath(location.search), { replace: true });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível entrar. Tente novamente.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-shell">
      <FantasyArtwork />

      <section className="login-panel">
        <BrandLogo className="mobile-brand" />

        <div className="login-card">
          <div className="login-heading">
            <span className="eyebrow">BEM-VINDO DE VOLTA</span>
            <h2>Entre na sua conta</h2>
            <p>Suas aventuras continuam de onde pararam.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="username">Nome de usuário</label>
            <input
              autoComplete="username"
              id="username"
              name="username"
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Ex.: mestre_da_mesa"
              required
              value={username}
            />

            <div className="password-label">
              <label htmlFor="password">Senha</label>
            </div>
            <input
              autoComplete="current-password"
              id="password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Digite sua senha"
              required
              type="password"
              value={password}
            />

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button className="button button-primary login-button" disabled={isSubmitting}>
              {isSubmitting ? 'Entrando...' : 'Entrar na mesa'}
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          <div className="login-divider">
            <span />
            <span>UMA JORNADA DE CADA VEZ</span>
            <span />
          </div>

          <p className="login-note">
            Ainda não tem uma conta?{' '}
            <Link to={`/register${location.search}`}>Criar conta</Link>
          </p>
        </div>

        <p className="panel-legal">© 2026 PLAYGRID · SUA MESA, SUAS REGRAS</p>
      </section>
    </main>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await register(username.trim(), password);
      navigate(`/login${location.search}`, {
        replace: true,
        state: { registeredUsername: username.trim() },
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível criar a conta.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-panel register-panel">
        <BrandLogo className="mobile-brand" />
        <div className="login-card">
          <div className="login-heading">
            <span className="eyebrow">UMA CONTA PARA TODAS AS MESAS</span>
            <h2>Crie sua conta</h2>
            <p>Seu papel de GM ou PLAYER é definido em cada campanha.</p>
          </div>
          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="register-username">Nome de usuário</label>
            <input
              autoComplete="username"
              id="register-username"
              maxLength={60}
              onChange={(event) => setUsername(event.target.value)}
              required
              value={username}
            />
            <div className="password-label">
              <label htmlFor="register-password">Senha</label>
            </div>
            <input
              autoComplete="new-password"
              id="register-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
            {error && <p className="form-error" role="alert">{error}</p>}
            <button
              className="button button-primary login-button"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? 'Criando conta...' : 'Criar conta'}
              <span aria-hidden="true">↗</span>
            </button>
          </form>
          <p className="login-note">
            Já tem uma conta? <Link to={`/login${location.search}`}>Entrar</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

function InvitePage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [token, setToken] = useState(getToken());
  const [campaignName, setCampaignName] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);

  useEffect(() => {
    let active = true;
    getInvitePreview(code)
      .then((preview) => {
        if (!active) return;
        setCampaignName(preview.campaignName);
        setCampaignId(preview.campaignId);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Este convite não é válido.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [code]);

  async function handleAccept() {
    if (!token) {
      const returnPath = `/invite/${encodeURIComponent(code)}`;
      navigate(`/login?redirect=${encodeURIComponent(returnPath)}`, {
        replace: true,
      });
      return;
    }
    setIsAccepting(true);
    setError('');
    try {
      const membership = await acceptInvite(token, code);
      navigate(`/campaigns/${membership.campaignId}`, { replace: true });
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
      }
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível aceitar o convite.',
      );
    } finally {
      setIsAccepting(false);
    }
  }

  const returnQuery = `?redirect=${encodeURIComponent(location.pathname)}`;

  return (
    <main className="invite-page">
      <BrandLogo />
      {isLoading ? (
        <p role="status">Verificando convite...</p>
      ) : error && !campaignId ? (
        <section className="invite-card" role="alert">
          <span className="eyebrow">CONVITE INDISPONÍVEL</span>
          <h1>Este convite não pode ser usado.</h1>
          <p>{error}</p>
          <Link className="button button-secondary" to="/">
            Voltar ao início
          </Link>
        </section>
      ) : (
        <section className="invite-card">
          <span className="eyebrow">VOCÊ FOI CONVIDADO</span>
          <h1>{campaignName}</h1>
          <p>Entre na campanha como PLAYER com sua conta Playgrid.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          {token ? (
            <button
              className="button button-primary"
              disabled={isAccepting}
              onClick={() => void handleAccept()}
              type="button"
            >
              {isAccepting ? 'Entrando...' : 'Aceitar convite'}
            </button>
          ) : (
            <div className="invite-actions">
              <Link className="button button-primary" to={`/login${returnQuery}`}>
                Entrar para aceitar
              </Link>
              <Link className="button button-secondary" to={`/register${returnQuery}`}>
                Criar conta
              </Link>
            </div>
          )}
        </section>
      )}
    </main>
  );
}

function DashboardTokenPreview({
  source,
  name,
}: {
  source: string;
  name: string;
}) {
  const imageUrl = useBundledAssetUrl(source, 'tokens');
  return (
    <img
      alt={`Token selecionado para ${name}`}
      className="campaign-dashboard-token"
      src={imageUrl}
    />
  );
}

function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignDashboard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);
  const [campaignName, setCampaignName] = useState('');
  const [campaignDescription, setCampaignDescription] = useState('');
  const [createError, setCreateError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [inviteLinks, setInviteLinks] = useState<Record<string, string>>({});
  const [inviteMessages, setInviteMessages] = useState<
    Record<string, { text: string; isError: boolean }>
  >({});
  const token = getToken();
  const onboardingIntent = new URLSearchParams(location.search).get('intent');

  useEffect(() => {
    if (!token) {
      navigate('/', { replace: true });
      return;
    }

    let active = true;
    setIsLoading(true);
    setPageError('');

    Promise.all([getProfile(token), getCampaigns(token)])
      .then(([currentProfile, currentCampaigns]) => {
        if (active) {
          setProfile(currentProfile);
          setCampaigns(currentCampaigns);
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return;

        if (requestError instanceof ApiError && requestError.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          navigate('/', { replace: true });
          return;
        }

        setPageError(
          requestError instanceof Error
            ? requestError.message
            : 'Não foi possível carregar suas campanhas.',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate, token]);

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    navigate('/', { replace: true });
  }

  function openCampaignWizard() {
    setCreateStep(1);
    setCreateError('');
    setCampaignName('');
    setCampaignDescription('');
    setIsCreateOpen(true);
  }

  function handleCampaignWizardSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createStep === 1) {
      setCreateStep(2);
      return;
    }
    if (createStep === 2) {
      setCreateStep(3);
      return;
    }
    void handleCreateCampaign();
  }

  async function handleCreateCampaign() {
    if (!token) return;

    setIsCreating(true);
    setCreateError('');
    try {
      const campaign = await createCampaign(token, {
        name: campaignName.trim(),
        description: campaignDescription.trim() || null,
      });
      setIsCreateOpen(false);
      const campaignId = getCampaignId(campaign);
      let generatedInviteUrl: string | undefined;
      let inviteError: string | undefined;
      try {
        const invite = await createCampaignInvite(token, campaignId);
        generatedInviteUrl = `${window.location.origin}/invite/${invite.code}`;
      } catch (requestError) {
        inviteError =
          requestError instanceof Error
            ? `Campanha criada; não foi possível gerar o convite: ${requestError.message}`
            : 'Campanha criada; não foi possível gerar o convite.';
      }
      navigate(`/campaigns/${encodeURIComponent(campaignId)}`, {
        state: { generatedInviteUrl, inviteError },
      });
    } catch (requestError) {
      setCreateError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível criar a campanha.',
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleGenerateInvite(campaign: CampaignDashboard) {
    if (!token) return;
    const campaignId = getCampaignId(campaign);
    setInviteMessages((current) => ({
      ...current,
      [campaignId]: { text: '', isError: false },
    }));
    try {
      const invite = await createCampaignInvite(token, campaignId);
      setInviteLinks((current) => ({
        ...current,
        [campaignId]: `${window.location.origin}/invite/${invite.code}`,
      }));
      setCampaigns((current) =>
        current.map((entry) =>
          getCampaignId(entry) === campaignId
            ? { ...entry, hasActiveInvite: true }
            : entry,
        ),
      );
      setInviteMessages((current) => ({
        ...current,
        [campaignId]: {
          text: 'Convite criado. Copie e envie ao jogador.',
          isError: false,
        },
      }));
    } catch (requestError) {
      setInviteMessages((current) => ({
        ...current,
        [campaignId]: {
          text:
            requestError instanceof Error
              ? requestError.message
              : 'Não foi possível gerar o convite.',
          isError: true,
        },
      }));
    }
  }

  async function handleCopyInvite(campaignId: string) {
    const link = inviteLinks[campaignId];
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setInviteMessages((current) => ({
        ...current,
        [campaignId]: { text: 'Link copiado.', isError: false },
      }));
    } catch {
      setInviteMessages((current) => ({
        ...current,
        [campaignId]: {
          text: 'Não foi possível copiar. Selecione e copie o link.',
          isError: true,
        },
      }));
    }
  }

  async function handleRevokeInvite(campaign: CampaignDashboard) {
    const campaignId = getCampaignId(campaign);
    if (
      !token ||
      !window.confirm(`Revogar o convite de "${campaign.name}"?`)
    ) {
      return;
    }
    try {
      await revokeCampaignInvite(token, campaignId);
      setInviteLinks((current) => {
        const next = { ...current };
        delete next[campaignId];
        return next;
      });
      setCampaigns((current) =>
        current.map((entry) =>
          getCampaignId(entry) === campaignId
            ? { ...entry, hasActiveInvite: false }
            : entry,
        ),
      );
      setInviteMessages((current) => ({
        ...current,
        [campaignId]: { text: 'Convite revogado.', isError: false },
      }));
    } catch (requestError) {
      setInviteMessages((current) => ({
        ...current,
        [campaignId]: {
          text:
            requestError instanceof Error
              ? requestError.message
              : 'Não foi possível revogar o convite.',
          isError: true,
        },
      }));
    }
  }

  function handleOpenInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = inviteCode.trim();
    if (code) navigate(`/invite/${encodeURIComponent(code)}`);
  }

  const firstName = profile?.username ?? 'Aventureiro';
  const today = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  })
    .format(new Date())
    .toLocaleUpperCase('pt-BR');

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <BrandLogo className="sidebar-brand" />

        <div className="workspace-switcher">
          <div className="workspace-avatar">P</div>
          <div>
            <span className="workspace-label">ESPAÇO DE JOGO</span>
            <strong>Minha mesa</strong>
          </div>
          <span className="switcher-chevron" aria-hidden="true">⌄</span>
        </div>

        <nav className="side-nav" aria-label="Navegação principal">
          <span className="nav-section-label">JOGAR</span>
          <a className="nav-link active" href="/dashboard">
            <span className="nav-icon dice-icon" aria-hidden="true">✣</span>
            <span>Campanhas</span>
            <span className="nav-count">{campaigns.length}</span>
          </a>
          <span className="nav-link nav-link-muted" aria-disabled="true">
            <span className="nav-icon" aria-hidden="true">▧</span>
            <span>Biblioteca</span>
            <span className="nav-soon">EM BREVE</span>
          </span>

          <span className="nav-section-label nav-section-spaced">FERRAMENTAS</span>
          <Link className="nav-link" to="/characters">
            <span className="nav-icon" aria-hidden="true">◈</span>
            <span>Personagens</span>
          </Link>
          <span className="nav-link nav-link-muted" aria-disabled="true">
            <span className="nav-icon" aria-hidden="true">⌘</span>
            <span>Configurações</span>
          </span>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-spark" aria-hidden="true">✦</span>
            <strong>Uma boa história começa com uma boa mesa.</strong>
            <span>Prepare o cenário. O resto é magia.</span>
          </div>
          <button className="profile-menu" onClick={handleLogout}>
            <span className="profile-avatar">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <span className="profile-menu-copy">
              <strong>{firstName}</strong>
              <small>Sair da conta</small>
            </span>
            <span className="profile-menu-dots" aria-hidden="true">···</span>
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="breadcrumbs">
            <span>Minha mesa</span>
            <span className="breadcrumb-separator">/</span>
            <strong>Campanhas</strong>
          </div>
          <div className="topbar-actions">
            <span className="connection-status">
              <span />
              MESA ONLINE
            </span>
            <button
              className="topbar-avatar"
              onClick={handleLogout}
              title="Sair da conta"
            >
              {firstName.charAt(0).toUpperCase()}
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-row">
            <div>
              <span className="eyebrow">{today}</span>
              <h1>
                Olá, {firstName}<span className="heading-period">.</span>
              </h1>
              <p>Qual história vamos contar hoje?</p>
            </div>
            <div className="dashboard-welcome-actions">
              <Link className="button button-secondary" to="/characters">
                Meus personagens
              </Link>
              <button
                className="button button-primary create-campaign-button"
                onClick={openCampaignWizard}
                type="button"
              >
                <span className="plus-icon" aria-hidden="true">+</span>
                Nova campanha
              </button>
            </div>
          </section>

          <section className="campaigns-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">SEU UNIVERSO</span>
                <h2>Suas campanhas</h2>
              </div>
              <span className="campaign-total">
                {campaigns.length.toString().padStart(2, '0')} CAMPANHAS
              </span>
            </div>

            {isLoading ? (
              <div
                aria-label="Carregando campanhas"
                className="campaign-grid campaign-grid-skeletons"
                role="status"
              >
                {[0, 1, 2].map((item) => (
                  <div className="campaign-skeleton" key={item}>
                    <span />
                    <i />
                    <i />
                  </div>
                ))}
              </div>
            ) : pageError ? (
              <div className="state-card state-error" role="alert">
                <span className="state-symbol">!</span>
                <strong>Não foi possível abrir sua mesa</strong>
                <p>{pageError}</p>
                <button className="button button-secondary" onClick={() => window.location.reload()}>
                  Tentar novamente
                </button>
              </div>
            ) : campaigns.length === 0 ? (
              <div className="empty-state">
                <div className="empty-art" aria-hidden="true">
                  <span className="empty-ring ring-a" />
                  <span className="empty-ring ring-b" />
                  <span className="empty-die">d20</span>
                  <span className="empty-star">✦</span>
                </div>
                <span className="eyebrow">PRIMEIRO ACESSO</span>
                <h3>
                  {onboardingIntent === 'gm'
                    ? 'Nenhuma campanha criada'
                    : onboardingIntent === 'player'
                      ? 'Você ainda não participa de nenhuma campanha'
                      : 'Crie sua primeira campanha ou entre com um convite.'}
                </h3>
                <p>
                  {onboardingIntent === 'gm'
                    ? 'Crie sua primeira mesa e prepare o convite para seu grupo.'
                    : onboardingIntent === 'player'
                      ? 'Informe o código recebido pelo mestre para entrar na mesa.'
                      : 'Uma conta pode mestrar algumas campanhas e jogar em outras.'}
                </p>
                {onboardingIntent !== 'player' && (
                  <button
                    className="button button-primary"
                    onClick={openCampaignWizard}
                    type="button"
                  >
                    <span className="plus-icon" aria-hidden="true">+</span>
                    Criar campanha
                  </button>
                )}
                {onboardingIntent !== 'gm' && (
                  <form className="dashboard-invite-form" onSubmit={handleOpenInvite}>
                    <label htmlFor="dashboard-invite-code">
                      {onboardingIntent === 'player' ? 'Inserir convite' : 'Recebeu um convite?'}
                    </label>
                    <div>
                      <input
                        id="dashboard-invite-code"
                        onChange={(event) => setInviteCode(event.target.value)}
                        placeholder="Cole o código do convite"
                        required
                        value={inviteCode}
                      />
                      <button className="button button-secondary" type="submit">
                        Continuar
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div className="campaign-grid">
                {campaigns.map((campaign, index) => (
                  <article className="campaign-card" key={getCampaignId(campaign)}>
                    <div className={`campaign-cover cover-${index % 3}`}>
                      <span className="cover-grid" />
                      <span className="cover-moon" />
                      <span className="cover-label">CAMPANHA · {String(index + 1).padStart(2, '0')}</span>
                      <span className="cover-emblem" aria-hidden="true">
                        {index % 3 === 0 ? '✧' : index % 3 === 1 ? '⌘' : '✦'}
                      </span>
                    </div>
                    <div className="campaign-card-body">
                      <div className="campaign-card-title">
                        <div>
                          <h3>{campaign.name}</h3>
                          <span className="campaign-status">
                            <span />
                            {campaign.role === 'GM' ? 'MESTRANDO' : 'JOGANDO'}
                          </span>
                        </div>
                        <button
                          aria-label={`Opções da campanha ${campaign.name}`}
                          className="card-more"
                          title={campaign.description ?? 'Campanha'}
                        >
                          ···
                        </button>
                      </div>
                      <p className="campaign-description">
                        {campaign.description || 'Uma nova aventura aguarda por você e seu grupo.'}
                      </p>
                      <p className="campaign-dashboard-stats">
                        {campaign.role === 'GM'
                          ? `${campaign.playerCount} jogadores · ${campaign.mapCount} mapas`
                          : `Personagem: ${campaign.characterName ?? 'ainda não escolhido'} · Token: ${campaign.tokenImageUrl ? 'selecionado' : 'pendente'}`}
                      </p>
                      {campaign.role === 'PLAYER' &&
                        campaign.tokenImageUrl &&
                        campaign.characterName && (
                          <DashboardTokenPreview
                            name={campaign.characterName}
                            source={campaign.tokenImageUrl}
                          />
                        )}
                      <div className="campaign-card-footer">
                        <span className="campaign-meta">
                          ✦ &nbsp;{campaign.role === 'GM' ? 'GM DA CAMPANHA' : 'PLAYER'}
                        </span>
                        <button
                          className="open-campaign"
                          onClick={() => navigate(`/campaigns/${getCampaignId(campaign)}`)}
                          type="button"
                        >
                          Abrir mesa <span aria-hidden="true">↗</span>
                        </button>
                      </div>
                      {campaign.role === 'PLAYER' ? (
                        <div className="campaign-onboarding-actions">
                          <Link
                            className="campaign-onboarding-link"
                            to={`/campaigns/${getCampaignId(campaign)}`}
                          >
                            {campaign.characterName ? 'Ver ficha e mesa' : 'Escolher personagem'}
                          </Link>
                          <Link className="campaign-onboarding-link" to="/characters">
                            Criar personagem
                          </Link>
                        </div>
                      ) : (
                        <div className="campaign-invite-actions">
                          <button
                            className="campaign-onboarding-link"
                            onClick={() => navigate(`/campaigns/${getCampaignId(campaign)}`, { state: { openMapUpload: true } })}
                            type="button"
                          >
                            Criar mapa
                          </button>
                          <button
                            className="campaign-onboarding-link"
                            onClick={() => void handleGenerateInvite(campaign)}
                            type="button"
                          >
                            {campaign.hasActiveInvite ? 'Gerar novo convite' : 'Gerar convite'}
                          </button>
                          {campaign.hasActiveInvite && (
                            <button
                              className="campaign-onboarding-link campaign-revoke-invite"
                              onClick={() => void handleRevokeInvite(campaign)}
                              type="button"
                            >
                              Revogar convite
                            </button>
                          )}
                          {inviteLinks[getCampaignId(campaign)] && (
                            <div className="campaign-invite-link">
                              <input
                                aria-label={`Link de convite de ${campaign.name}`}
                                readOnly
                                value={inviteLinks[getCampaignId(campaign)]}
                              />
                              <button
                                className="button button-secondary"
                                onClick={() => void handleCopyInvite(getCampaignId(campaign))}
                                type="button"
                              >
                                Copiar link
                              </button>
                            </div>
                          )}
                          {inviteMessages[getCampaignId(campaign)] && (
                            <p
                              className={
                                inviteMessages[getCampaignId(campaign)].isError
                                  ? 'campaign-invite-error'
                                  : 'campaign-invite-feedback'
                              }
                              role={inviteMessages[getCampaignId(campaign)].isError ? 'alert' : 'status'}
                            >
                              {inviteMessages[getCampaignId(campaign)].text}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                ))}

                <button
                  className="new-campaign-card"
                  onClick={openCampaignWizard}
                >
                  <span className="new-card-plus">+</span>
                  <strong>Criar nova campanha</strong>
                  <span>Seu próximo mundo começa aqui</span>
                </button>
              </div>
            )}
          </section>

          <footer className="dashboard-footer">
            <span>PLAYGRID <span className="footer-dot">·</span> SUA MESA, SUAS REGRAS</span>
            <span>FEITO PARA AVENTURAS EXTRAORDINÁRIAS</span>
          </footer>
        </div>
      </main>

      {isCreateOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsCreateOpen(false);
          }}
        >
          <section
            aria-labelledby="create-campaign-title"
            aria-modal="true"
            className="campaign-modal"
            role="dialog"
          >
            <button
              aria-label="Fechar"
              className="modal-close"
              onClick={() => {
                setIsCreateOpen(false);
                setCreateStep(1);
              }}
              type="button"
            >
              ×
            </button>
            <span className="eyebrow">PASSO {createStep} DE 3 · UM NOVO MUNDO</span>
            <h2 id="create-campaign-title">Criar campanha</h2>
            <p>
              {createStep === 1
                ? 'Escolha o nome que seu grupo verá.'
                : createStep === 2
                  ? 'Apresente sua aventura ao grupo.'
                  : 'Revise os detalhes e crie sua mesa.'}
            </p>
            <form className="create-form" onSubmit={handleCampaignWizardSubmit}>
              {createStep === 1 && (
                <>
                  <label htmlFor="campaign-name">Nome da campanha</label>
                  <input
                    autoFocus
                    id="campaign-name"
                    maxLength={100}
                    onChange={(event) => setCampaignName(event.target.value)}
                    placeholder="Ex.: As Crônicas de Valdoria"
                    required
                    value={campaignName}
                  />
                </>
              )}
              {createStep === 2 && (
                <>
                  <label htmlFor="campaign-description">
                    Descrição <span>OPCIONAL</span>
                  </label>
                  <textarea
                    autoFocus
                    id="campaign-description"
                    maxLength={500}
                    onChange={(event) => setCampaignDescription(event.target.value)}
                    placeholder="Uma pequena introdução para sua mesa..."
                    rows={4}
                    value={campaignDescription}
                  />
                </>
              )}
              {createStep === 3 && (
                <div className="campaign-wizard-review">
                  <span>Campanha</span>
                  <strong>{campaignName.trim()}</strong>
                  <span>Descrição</span>
                  <p>{campaignDescription.trim() || 'Nenhuma descrição informada.'}</p>
                  <span>Próximo passo</span>
                  <p>Vamos gerar um convite e abrir o painel da campanha.</p>
                </div>
              )}
              {createError && (
                <p className="form-error" role="alert">{createError}</p>
              )}
              <div className="campaign-wizard-actions">
                {createStep > 1 && (
                  <button
                    className="button button-secondary"
                    disabled={isCreating}
                    onClick={() => setCreateStep(createStep === 3 ? 2 : 1)}
                    type="button"
                  >
                    Voltar
                  </button>
                )}
                <button
                  className="button button-primary modal-submit"
                  disabled={isCreating || (createStep === 1 && !campaignName.trim())}
                  type="submit"
                >
                  {createStep < 3
                    ? 'Continuar'
                    : isCreating
                      ? 'Criando...'
                      : 'Criar campanha'}
                  <span aria-hidden="true">↗</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function LoginRoute() {
  const location = useLocation();
  return getToken() ? (
    <Navigate replace to={getPostLoginPath(location.search)} />
  ) : (
    <LoginPage />
  );
}

function HomeRoute() {
  const location = useLocation();
  if (getToken()) return <Navigate replace to="/dashboard" />;
  return new URLSearchParams(location.search).has('redirect') ? (
    <LoginPage />
  ) : (
    <LandingPage />
  );
}

function RegisterRoute() {
  const location = useLocation();
  return getToken() ? (
    <Navigate replace to={getPostLoginPath(location.search)} />
  ) : (
    <RegisterPage />
  );
}

function ProtectedDashboardRoute() {
  return getToken() ? <DashboardPage /> : <Navigate replace to="/" />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/register" element={<RegisterRoute />} />
      <Route path="/invite/:code" element={<InvitePage />} />
      <Route path="/dashboard" element={<ProtectedDashboardRoute />} />
      <Route
        path="/characters"
        element={getToken() ? <CharactersPage /> : <Navigate replace to="/" />}
      />
      <Route
        path="/campaigns/:campaignId"
        element={getToken() ? <CampaignMapsPage /> : <Navigate replace to="/" />}
      />
      <Route
        path="/campaigns/:campaignId/maps/:mapId"
        element={getToken() ? <MapViewPage /> : <Navigate replace to="/" />}
      />
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
