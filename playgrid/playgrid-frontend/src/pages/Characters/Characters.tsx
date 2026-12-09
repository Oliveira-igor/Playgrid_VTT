import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  assignCharacterToCampaign,
  ApiError,
  deleteCharacter,
  getCharacters,
} from '../../api';
import type { Character } from '../../api';
import CharacterSheet from '../../components/characters/CharacterSheet';
import { useBundledAssetUrl } from '../../hooks/useBundledAssetUrl';
import './Characters.scss';

const TOKEN_KEY = 'playgrid_access_token';

function getCharacterId(character: Character): string {
  return character.id ?? character._id ?? '';
}

function CharacterPortrait({ character }: { character: Character }) {
  const imageUrl = useBundledAssetUrl(character.tokenImageUrl, 'tokens');
  return (
    <img
      alt=""
      className="character-card-token"
      src={imageUrl}
    />
  );
}

export default function CharactersPage() {
  const token = localStorage.getItem(TOKEN_KEY);
  const location = useLocation();
  const navigate = useNavigate();
  const campaignId = new URLSearchParams(location.search).get('campaignId');
  const [characters, setCharacters] = useState<Character[]>([]);
  const [editing, setEditing] = useState<Character | null | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;
    getCharacters(token)
      .then((result) => {
        if (active) setCharacters(result);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        if (requestError instanceof ApiError && requestError.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          setError('Sua sessão expirou. Entre novamente.');
        } else {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Não foi possível carregar seus personagens.',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function handleDelete(character: Character) {
    const characterId = getCharacterId(character);
    if (!token || !characterId || !window.confirm(`Excluir ${character.name}?`)) {
      return;
    }
    setError('');
    try {
      await deleteCharacter(token, characterId);
      setCharacters((current) =>
        current.filter((entry) => getCharacterId(entry) !== characterId),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível excluir o personagem.',
      );
    }
  }

  async function handleSaved(saved: Character) {
    setCharacters((current) => {
      const exists = current.some(
        (entry) => getCharacterId(entry) === getCharacterId(saved),
      );
      return exists
        ? current.map((entry) =>
            getCharacterId(entry) === getCharacterId(saved) ? saved : entry,
          )
        : [saved, ...current];
    });
    setEditing(undefined);

    const characterId = getCharacterId(saved);
    if (!token || !campaignId || !characterId) return;
    try {
      await assignCharacterToCampaign(token, campaignId, characterId);
      navigate(`/campaigns/${encodeURIComponent(campaignId)}`, {
        replace: true,
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? `Ficha salva, mas não foi possível escolhê-la nesta campanha: ${requestError.message}`
          : 'Ficha salva, mas não foi possível escolhê-la nesta campanha.',
      );
    }
  }

  if (!token) return <Navigate replace to="/" />;

  return (
    <main className="characters-page">
      <header className="characters-header">
        <Link to="/dashboard">← Campanhas</Link>
        <Link aria-label="Playgrid" className="characters-brand" to="/dashboard">
          <img alt="" src="/playgrid-logo.png" />
          PLAYGRID
        </Link>
        <span>MEUS PERSONAGENS</span>
      </header>

      <section className="characters-content">
        <div className="characters-heading">
          <div>
            <span className="eyebrow">SEUS AVENTUREIROS</span>
            <h1>Personagens</h1>
            <p>Crie fichas e escolha quem vai participar de cada campanha.</p>
          </div>
          <button
            className="button button-primary"
            onClick={() => setEditing(null)}
            type="button"
          >
            + Criar personagem
          </button>
        </div>

        {error && <p className="characters-error" role="alert">{error}</p>}
        {isLoading ? (
          <div className="characters-state" role="status">Carregando fichas...</div>
        ) : characters.length === 0 ? (
          <div className="characters-empty">
            <span aria-hidden="true">✦</span>
            <h2>Sua história começa com um personagem.</h2>
            <p>Monte sua ficha para entrar nas campanhas como jogador.</p>
            <button
              className="button button-primary"
              onClick={() => setEditing(null)}
              type="button"
            >
              Criar primeira ficha
            </button>
          </div>
        ) : (
          <div className="characters-grid">
            {characters.map((character) => (
              <article className="character-card" key={getCharacterId(character)}>
                {character.tokenImageUrl ? (
                  <CharacterPortrait character={character} />
                ) : (
                  <span className="character-card-token character-card-placeholder">
                    {character.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="character-card-main">
                  <span className="eyebrow">
                    {character.race || 'Aventureiro'} · NÍVEL {character.level}
                  </span>
                  <h2>{character.name}</h2>
                  <p>{character.class}</p>
                  <div className="character-card-stats">
                    <span>HP <strong>{character.hp}/{character.maxHp}</strong></span>
                    <span>CA <strong>{character.ac}</strong></span>
                  </div>
                  <div className="character-card-actions">
                    <button
                      className="button button-secondary"
                      onClick={() => setEditing(character)}
                      type="button"
                    >
                      Editar ficha
                    </button>
                    <button
                      className="character-delete"
                      onClick={() => void handleDelete(character)}
                      type="button"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {editing !== undefined && (
        <CharacterSheet
          character={editing}
          key={editing ? getCharacterId(editing) : 'new-character'}
          onClose={() => setEditing(undefined)}
          onSaved={handleSaved}
          token={token}
        />
      )}
    </main>
  );
}
