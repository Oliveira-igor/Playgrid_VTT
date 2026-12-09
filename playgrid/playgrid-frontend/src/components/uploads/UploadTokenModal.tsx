import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  createToken,
  getCampaignCharacters,
  uploadTokenImage,
} from '../../api';
import type { CampaignCharacter, MapToken } from '../../api';
import { useBundledAssetUrl } from '../../hooks/useBundledAssetUrl';
import './UploadModal.scss';

interface UploadTokenModalProps {
  campaignId: string;
  mapId: string;
  mapWidth: number;
  mapHeight: number;
  token: string;
  onClose: () => void;
  onCreated: (token: MapToken) => void;
}

const MAX_TOKEN_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export default function UploadTokenModal({
  campaignId,
  mapId,
  mapWidth,
  mapHeight,
  token,
  onClose,
  onCreated,
}: UploadTokenModalProps) {
  const [name, setName] = useState('');
  const [size, setSize] = useState(1);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [characters, setCharacters] = useState<CampaignCharacter[]>([]);
  const [selectedCharacterId, setSelectedCharacterId] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const selectedCharacter = characters.find(
    ({ character }) =>
      (character.id ?? character._id) === selectedCharacterId,
  )?.character;
  const selectedCharacterImageUrl = useBundledAssetUrl(
    selectedCharacter?.tokenImageUrl ?? '',
    'tokens',
  );

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let active = true;
    getCampaignCharacters(token, campaignId)
      .then((result) => {
        if (active) setCharacters(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Não foi possível carregar os personagens da campanha.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [campaignId, token]);

  function handleFileChange(selected: File | undefined) {
    setError('');
    if (!selected) {
      setFile(null);
      return;
    }
    if (!IMAGE_TYPES.has(selected.type)) {
      setError('Tokens aceitam apenas imagens PNG, JPG ou WEBP.');
      setFile(null);
      return;
    }
    if (selected.size > MAX_TOKEN_SIZE) {
      setError('A imagem do token deve ter no máximo 5 MB.');
      setFile(null);
      return;
    }
    setFile(selected);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (selectedCharacter && !selectedCharacter.tokenImageUrl) {
      setError('Este personagem ainda não tem uma imagem de token na ficha.');
      return;
    }
    if (!selectedCharacter && !file) {
      setError('Selecione a imagem do token.');
      return;
    }

    setIsSaving(true);
    try {
      const uploadedImage = selectedCharacter || !file
        ? null
        : await uploadTokenImage(token, file);
      const imageUrl = selectedCharacter?.tokenImageUrl ?? uploadedImage?.url;
      if (!imageUrl) {
        throw new Error('Não foi possível obter a imagem do token.');
      }
      const createdToken = await createToken(token, campaignId, mapId, {
        name: selectedCharacter?.name ?? name.trim(),
        imageUrl,
        x: Math.max(0, Math.round(mapWidth / 2)),
        y: Math.max(0, Math.round(mapHeight / 2)),
        size,
        rotation: 0,
        ...(selectedCharacterId ? { characterId: selectedCharacterId } : {}),
      });
      onCreated(createdToken);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível enviar o token.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="upload-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        aria-labelledby="upload-token-title"
        aria-modal="true"
        className="upload-modal upload-token-modal"
        role="dialog"
      >
        <button
          aria-label="Fechar"
          className="upload-modal-close"
          disabled={isSaving}
          onClick={onClose}
          type="button"
        >
          ×
        </button>
        <span className="eyebrow">PEÇA DA MESA</span>
        <h2 id="upload-token-title">Adicionar token</h2>
        <p>Envie a arte; o token será associado a este mapa.</p>

        <form className="upload-modal-form" onSubmit={handleSubmit}>
          {characters.length > 0 && (
            <label htmlFor="character-token">
              Usar o token de um personagem da campanha
              <select
                id="character-token"
                onChange={(event) => {
                  setSelectedCharacterId(event.target.value);
                  setError('');
                }}
                value={selectedCharacterId}
              >
                <option value="">Enviar uma imagem avulsa</option>
                {characters.map(({ character }) => (
                  <option
                    disabled={!character.tokenImageUrl}
                    key={character.id ?? character._id}
                    value={character.id ?? character._id}
                  >
                    {character.name}
                    {!character.tokenImageUrl ? ' (sem imagem)' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
          {selectedCharacterId ? (
            <p>
              O token usará a imagem padrão de{' '}
              {characters.find(
                ({ character }) =>
                  (character.id ?? character._id) === selectedCharacterId,
              )?.character.name ?? 'personagem'}.
            </p>
          ) : (
            <>
              <label htmlFor="token-name">Nome do token</label>
              <input
                id="token-name"
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
              <label className="upload-file-picker" htmlFor="token-image">
                {file ? file.name : 'Selecionar imagem do token'}
                <input
                  accept="image/png,image/jpeg,image/webp"
                  id="token-image"
                  onChange={(event) => handleFileChange(event.target.files?.[0])}
                  type="file"
                />
              </label>
            </>
          )}
          {(previewUrl || selectedCharacterId) && (
            <img
              className="upload-image-preview token-image-preview"
              src={previewUrl ?? selectedCharacterImageUrl}
              alt="Prévia do token"
            />
          )}
          <label htmlFor="token-size">Tamanho em quadrados da grade</label>
          <input
            id="token-size"
            max={6}
            min={1}
            onChange={(event) => setSize(Number(event.target.value))}
            type="number"
            value={size}
          />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary upload-submit" disabled={isSaving} type="submit">
            {isSaving ? 'Enviando token...' : 'Enviar e criar token'}
          </button>
        </form>
      </section>
    </div>
  );
}
