import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  addCampaignMember,
  assignCharacterToCampaign,
  ApiError,
  deleteMap,
  getCampaign,
  getCampaignCharacters,
  getCampaignMaps,
  getCampaignMembers,
  getCharacters,
  getProfile,
} from '../../api';
import type {
  Campaign,
  CampaignCharacter,
  CampaignMember,
  Character,
  MapDetails,
} from '../../api';
import UploadMapModal from '../../components/uploads/UploadMapModal';
import { useBundledAssetUrl } from '../../hooks/useBundledAssetUrl';
import './CampaignMaps.scss';

const TOKEN_KEY = 'playgrid_access_token';

function getId(value: string | { id?: string; _id?: string } | undefined) {
  return typeof value === 'string' ? value : value?.id ?? value?._id;
}

interface CampaignNavigationState {
  generatedInviteUrl?: string;
  inviteError?: string;
  openMapUpload?: boolean;
}

function isCampaignNavigationState(value: unknown): value is CampaignNavigationState {
  return typeof value === 'object' && value !== null;
}

function MapCard({
  map,
  campaignId,
  isGM,
  onDelete,
}: {
  map: MapDetails;
  campaignId: string;
  isGM: boolean;
  onDelete: (map: MapDetails) => void;
}) {
  const imageUrl = useBundledAssetUrl(map.imageUrl, 'maps');

  return (
    <article className="campaign-map-card">
      <Link
        className="campaign-map-link"
        to={`/campaigns/${campaignId}/maps/${getId(map)}`}
      >
        <img alt="" className="campaign-map-image" src={imageUrl} />
        <div className="campaign-map-copy">
          <h3>{map.name}</h3>
          <p>{map.description || 'Mapa de batalha'}</p>
          <span>{map.width} × {map.height} px · grade {map.gridSize}px</span>
        </div>
      </Link>
      {isGM && (
        <button
          aria-label={`Excluir mapa ${map.name}`}
          className="campaign-map-delete"
          onClick={() => onDelete(map)}
          type="button"
        >
          Excluir
        </button>
      )}
    </article>
  );
}

function CharacterTokenPreview({
  name,
  source,
}: {
  name: string;
  source: string;
}) {
  const imageUrl = useBundledAssetUrl(source, 'tokens');
  return (
    <img
      alt={`Token de ${name}`}
      className="campaign-character-token"
      src={imageUrl}
    />
  );
}

export default function CampaignMapsPage() {
  const { campaignId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const navigationState: CampaignNavigationState = isCampaignNavigationState(location.state)
    ? location.state
    : {};
  const token = localStorage.getItem(TOKEN_KEY);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [maps, setMaps] = useState<MapDetails[]>([]);
  const [members, setMembers] = useState<CampaignMember[]>([]);
  const [characters, setCharacters] = useState<CampaignCharacter[]>([]);
  const [ownedCharacters, setOwnedCharacters] = useState<Character[]>([]);
  const [selectedCharacterId, setSelectedCharacterId] = useState('');
  const [characterError, setCharacterError] = useState('');
  const [isAssigningCharacter, setIsAssigningCharacter] = useState(false);
  const [isGM, setIsGM] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [memberError, setMemberError] = useState('');
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState(
    typeof navigationState.inviteError === 'string'
      ? navigationState.inviteError
      : '',
  );
  const [didOpenMapUpload, setDidOpenMapUpload] = useState(false);
  const generatedInviteUrl =
    typeof navigationState.generatedInviteUrl === 'string'
      ? navigationState.generatedInviteUrl
      : '';
  const playerMembers = members.filter((member) => member.role === 'PLAYER');
  const selectedCharacter = ownedCharacters.find(
    (character) => getId(character) === selectedCharacterId,
  );

  useEffect(() => {
    if (!token || !campaignId) return;
    const accessToken = token;
    let active = true;

    async function loadCampaign() {
      setIsLoading(true);
      setError('');
      try {
        const [campaignDetails, profile, campaignMaps, assignedCharacters] = await Promise.all([
          getCampaign(accessToken, campaignId),
          getProfile(accessToken),
          getCampaignMaps(accessToken, campaignId),
          getCampaignCharacters(accessToken, campaignId),
        ]);
        if (!active) return;

        const owner = getId(campaignDetails.owner);
        const isCampaignGM = owner === profile.userId;
        const campaignMembers = isCampaignGM
          ? await getCampaignMembers(accessToken, campaignId)
          : [];
        const playerCharacters = isCampaignGM
          ? []
          : await getCharacters(accessToken);
        if (!active) return;

        setCampaign(campaignDetails);
        setMaps(campaignMaps);
        setIsGM(isCampaignGM);
        setMembers(campaignMembers);
        setCharacters(assignedCharacters);
        setOwnedCharacters(playerCharacters);
        const myCharacter = assignedCharacters.find(
          (entry: CampaignCharacter) => entry.playerId === profile.userId,
        )?.character;
        setSelectedCharacterId(
          myCharacter ? getId(myCharacter) ?? '' : '',
        );
      } catch (requestError) {
        if (!active) return;
        if (requestError instanceof ApiError && requestError.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          navigate('/', { replace: true });
          return;
        }
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Não foi possível carregar esta campanha.',
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadCampaign();
    return () => {
      active = false;
    };
  }, [campaignId, navigate, reloadKey, token]);

  useEffect(() => {
    if (
      !isLoading &&
      isGM &&
      navigationState.openMapUpload === true &&
      !didOpenMapUpload
    ) {
      setIsUploadOpen(true);
      setDidOpenMapUpload(true);
    }
  }, [didOpenMapUpload, isGM, isLoading, navigationState.openMapUpload]);

  async function handleCopyGeneratedInvite() {
    if (!generatedInviteUrl) return;
    try {
      await navigator.clipboard.writeText(generatedInviteUrl);
      setInviteFeedback('Convite copiado. Envie o link para seus jogadores.');
    } catch {
      setInviteFeedback(
        'Não foi possível copiar automaticamente. Selecione e copie o link.',
      );
    }
  }

  async function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setMemberError('');
    setIsAddingMember(true);
    try {
      const member = await addCampaignMember(token, campaignId, username.trim());
      setMembers((current) => [...current, member]);
      setUsername('');
    } catch (requestError) {
      setMemberError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível adicionar o jogador.',
      );
    } finally {
      setIsAddingMember(false);
    }
  }

  async function handleChooseCharacter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !selectedCharacterId) return;
    setCharacterError('');
    setIsAssigningCharacter(true);
    try {
      const assignment = await assignCharacterToCampaign(
        token,
        campaignId,
        selectedCharacterId,
      );
      setCharacters((current) => [
        ...current.filter((entry) => entry.playerId !== assignment.playerId),
        assignment,
      ]);
    } catch (requestError) {
      setCharacterError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível escolher esse personagem.',
      );
    } finally {
      setIsAssigningCharacter(false);
    }
  }

  async function handleDeleteMap(map: MapDetails) {
    const mapId = getId(map);
    if (!token || !mapId || !window.confirm(`Excluir o mapa "${map.name}"?`)) {
      return;
    }
    try {
      await deleteMap(token, campaignId, mapId);
      setMaps((current) => current.filter((item) => getId(item) !== mapId));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível excluir o mapa.',
      );
    }
  }

  if (!token) return <Navigate replace to="/" />;

  return (
    <main className="campaign-maps-page">
      <header className="campaign-maps-header">
        <Link className="campaign-maps-back" to="/dashboard">
          <span aria-hidden="true">←</span> Campanhas
        </Link>
        <Link aria-label="Playgrid" className="campaign-maps-brand" to="/dashboard">
          <img alt="" src="/playgrid-logo.png" />
          PLAYGRID
        </Link>
        <span className="campaign-role">{isGM ? 'GM' : 'PLAYER'}</span>
      </header>

      <div className="campaign-maps-content">
        {isLoading ? (
          <section className="campaign-maps-state" role="status">
            <span className="loading-orb" />
            <p>Carregando campanha...</p>
          </section>
        ) : error && !campaign ? (
          <section className="campaign-maps-state campaign-maps-error" role="alert">
            <h1>Não foi possível abrir a campanha</h1>
            <p>{error}</p>
            <button
              className="button button-secondary"
              onClick={() => setReloadKey((value) => value + 1)}
              type="button"
            >
              Tentar novamente
            </button>
          </section>
        ) : (
          <>
            <section className="campaign-maps-heading">
              <div>
                <span className="eyebrow">MESA DE AVENTURA</span>
                <h1>{campaign?.name}</h1>
                <p>{campaign?.description || 'Mapas e jogadores desta campanha.'}</p>
              </div>
              {isGM && (
                <button
                  className="button button-primary"
                  onClick={() => setIsUploadOpen(true)}
                  type="button"
                >
                  <span aria-hidden="true">+</span> Adicionar mapa
                </button>
              )}
            </section>

            {error && <p className="campaign-page-error" role="alert">{error}</p>}
            {isGM && generatedInviteUrl && (
              <section className="campaign-onboarding-invite">
                <div>
                  <span className="eyebrow">MESA PRONTA</span>
                  <h2>Convide seu grupo</h2>
                  <p>A campanha foi criada e o convite já está ativo.</p>
                </div>
                <div className="campaign-invite-link">
                  <input aria-label="Link do convite" readOnly value={generatedInviteUrl} />
                  <button
                    className="button button-secondary"
                    onClick={() => void handleCopyGeneratedInvite()}
                    type="button"
                  >
                    Copiar convite
                  </button>
                </div>
                {inviteFeedback && (
                  <p
                    className={
                      inviteFeedback.toLocaleLowerCase('pt-BR').includes('não foi possível')
                        ? 'campaign-invite-error'
                        : 'campaign-invite-feedback'
                    }
                    role={
                      inviteFeedback.toLocaleLowerCase('pt-BR').includes('não foi possível')
                        ? 'alert'
                        : 'status'
                    }
                  >
                    {inviteFeedback}
                  </p>
                )}
              </section>
            )}
            {isGM && !generatedInviteUrl && inviteFeedback && (
              <p className="campaign-page-error" role="alert">{inviteFeedback}</p>
            )}

            <section className="campaign-maps-section">
              <div className="campaign-maps-section-title">
                <div>
                  <span className="eyebrow">CENÁRIOS</span>
                  <h2>Mapas da campanha</h2>
                </div>
                <span>{maps.length.toString().padStart(2, '0')} MAPAS</span>
              </div>

              {maps.length === 0 ? (
                <div className="campaign-maps-empty">
                  <span aria-hidden="true">▧</span>
                  <h3>Nenhum mapa foi adicionado</h3>
                  <p>O GM pode enviar uma imagem para preparar o primeiro cenário.</p>
                  {isGM && (
                    <button
                      className="button button-primary"
                      onClick={() => setIsUploadOpen(true)}
                      type="button"
                    >
                      Adicionar primeiro mapa
                    </button>
                  )}
                </div>
              ) : (
                <div className="campaign-map-grid">
                  {maps.map((map) => (
                    <MapCard
                      campaignId={campaignId}
                      isGM={isGM}
                      key={getId(map)}
                      map={map}
                      onDelete={handleDeleteMap}
                    />
                  ))}
                </div>
              )}
            </section>

            {isGM ? (
              <section className="campaign-characters-section">
                <div className="campaign-maps-section-title">
                  <div>
                    <span className="eyebrow">FICHAS DA MESA</span>
                    <h2>Personagens dos jogadores</h2>
                  </div>
                  <span>{characters.length.toString().padStart(2, '0')} FICHAS</span>
                </div>
                {characters.length ? (
                  <div className="campaign-character-grid">
                    {characters.map(({ character, playerId }) => (
                      <article
                        className="campaign-character-card"
                        key={`${playerId}-${getId(character)}`}
                      >
                        <div>
                          <span className="eyebrow">
                            {character.race || 'Aventureiro'} · NÍVEL {character.level}
                          </span>
                          <h3>{character.name}</h3>
                          <p>
                            {character.class} ·{' '}
                            {characters.find((entry) => entry.playerId === playerId)
                              ?.playerUsername ?? `Jogador ${playerId.slice(-6)}`}
                          </p>
                        </div>
                        <span className="campaign-character-stats">
                          HP {character.hp}/{character.maxHp} · CA {character.ac}
                        </span>
                        <div className="campaign-character-abilities">
                          FOR {character.strength} · DES {character.dexterity} · CON {character.constitution}
                          <br />
                          INT {character.intelligence} · SAB {character.wisdom} · CAR {character.charisma}
                        </div>
                        {character.tokenImageUrl && (
                          <CharacterTokenPreview
                            name={character.name}
                            source={character.tokenImageUrl}
                          />
                        )}
                        <p className="campaign-character-notes">
                          {character.notes || 'Sem notas na ficha.'}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="campaign-character-empty">
                    Nenhum jogador escolheu personagem para esta campanha.
                  </p>
                )}
              </section>
            ) : (
              <section className="campaign-characters-section">
                <div className="campaign-maps-section-title">
                  <div>
                    <span className="eyebrow">SUA FICHA NA MESA</span>
                    <h2>Escolha um personagem</h2>
                  </div>
                </div>
                <form
                  className="campaign-character-picker"
                  onSubmit={handleChooseCharacter}
                >
                  {ownedCharacters.length ? (
                    <>
                      <label htmlFor="campaign-character">
                        Um personagem ativo por campanha
                      </label>
                      <div>
                        <select
                          id="campaign-character"
                          onChange={(event) => setSelectedCharacterId(event.target.value)}
                          value={selectedCharacterId}
                        >
                          <option value="">Selecione sua ficha</option>
                          {ownedCharacters.map((character) => (
                            <option
                              key={getId(character)}
                              value={getId(character)}
                            >
                              {character.name} · {character.class} · Nv. {character.level}
                            </option>
                          ))}
                        </select>
                        <button
                          className="button button-primary"
                          disabled={!selectedCharacterId || isAssigningCharacter}
                          type="submit"
                        >
                          {isAssigningCharacter ? 'Salvando...' : 'Usar personagem'}
                        </button>
                      </div>
                      {characterError && (
                        <p className="form-error" role="alert">{characterError}</p>
                      )}
                    </>
                  ) : (
                    <p>
                      Você ainda não tem fichas.{' '}
                      <Link
                        className="button button-secondary"
                        to={`/characters?campaignId=${encodeURIComponent(campaignId)}`}
                      >
                        Criar personagem
                      </Link>
                    </p>
                  )}
                  {selectedCharacterId && (
                    <p className="campaign-character-selected">
                      Personagem selecionado:{' '}
                      <strong>
                        {ownedCharacters.find(
                          (character) => getId(character) === selectedCharacterId,
                        )?.name}
                      </strong>
                    </p>
                  )}
                  {selectedCharacter && (
                    <article className="campaign-character-card campaign-player-sheet">
                      <div>
                        <span className="eyebrow">
                          {selectedCharacter.race || 'Aventureiro'} · NÍVEL {selectedCharacter.level}
                        </span>
                        <h3>{selectedCharacter.name}</h3>
                        <p>{selectedCharacter.class}</p>
                      </div>
                      <span className="campaign-character-stats">
                        HP {selectedCharacter.hp}/{selectedCharacter.maxHp} · CA {selectedCharacter.ac}
                      </span>
                      <div className="campaign-character-abilities">
                        FOR {selectedCharacter.strength} · DES {selectedCharacter.dexterity} · CON {selectedCharacter.constitution}
                        <br />
                        INT {selectedCharacter.intelligence} · SAB {selectedCharacter.wisdom} · CAR {selectedCharacter.charisma}
                      </div>
                      {selectedCharacter.tokenImageUrl && (
                        <CharacterTokenPreview
                          name={selectedCharacter.name}
                          source={selectedCharacter.tokenImageUrl}
                        />
                      )}
                      <p className="campaign-character-notes">
                        {selectedCharacter.notes || 'Sem notas na ficha.'}
                      </p>
                    </article>
                  )}
                </form>
              </section>
            )}

            {isGM && (
              <section className="campaign-members-section">
                <div className="campaign-maps-section-title">
                  <div>
                    <span className="eyebrow">GRUPO</span>
                    <h2>Jogadores</h2>
                  </div>
                  <span>{playerMembers.length.toString().padStart(2, '0')} JOGADORES</span>
                </div>
                <form className="campaign-member-form" onSubmit={handleAddMember}>
                  <label htmlFor="member-username">Adicionar pelo nome de usuário</label>
                  <div>
                    <input
                      id="member-username"
                      maxLength={60}
                      onChange={(event) => setUsername(event.target.value)}
                      placeholder="Nome de usuário"
                      required
                      value={username}
                    />
                    <button
                      className="button button-primary"
                      disabled={isAddingMember}
                      type="submit"
                    >
                      {isAddingMember ? 'Adicionando...' : 'Adicionar jogador'}
                    </button>
                  </div>
                  {memberError && <p className="form-error" role="alert">{memberError}</p>}
                </form>
                <ul className="campaign-member-list">
                  {playerMembers.map((member) => (
                    <li key={member.userId}>
                      <span className="campaign-member-avatar">
                        {member.username.charAt(0).toUpperCase()}
                      </span>
                      <span>{member.username}</span>
                      <small>{member.role}</small>
                    </li>
                  ))}
                  {members.length === 0 && <li className="members-empty">Ainda não há jogadores convidados.</li>}
                </ul>
              </section>
            )}
          </>
        )}
      </div>

      {isUploadOpen && (
        <UploadMapModal
          campaignId={campaignId}
          onClose={() => setIsUploadOpen(false)}
          onCreated={(map) => {
            setMaps((current) => [...current, map]);
            setIsUploadOpen(false);
          }}
          token={token}
        />
      )}
    </main>
  );
}
