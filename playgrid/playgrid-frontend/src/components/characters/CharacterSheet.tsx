import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  createCharacter,
  updateCharacter,
  uploadTokenImage,
} from '../../api';
import type { Character, CharacterInput } from '../../api';
import { useBundledAssetUrl } from '../../hooks/useBundledAssetUrl';
import {
  getBundledTokenOptions,
  type BundledTokenOption,
} from '../../services/assetLibrary';
import './CharacterSheet.scss';

interface CharacterSheetProps {
  token: string;
  character: Character | null;
  onClose: () => void;
  onSaved: (character: Character) => void;
}

const EMPTY_CHARACTER: CharacterInput = {
  name: '',
  race: '',
  class: '',
  level: 1,
  hp: 10,
  maxHp: 10,
  ac: 10,
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
  notes: '',
  tokenImageUrl: '',
};

const ABILITIES = [
  ['strength', 'Força'],
  ['dexterity', 'Destreza'],
  ['constitution', 'Constituição'],
  ['intelligence', 'Inteligência'],
  ['wisdom', 'Sabedoria'],
  ['charisma', 'Carisma'],
] as const;

export default function CharacterSheet({
  token,
  character,
  onClose,
  onSaved,
}: CharacterSheetProps) {
  const [values, setValues] = useState<CharacterInput>(() =>
    character
      ? {
          name: character.name,
          race: character.race,
          class: character.class,
          level: character.level,
          hp: character.hp,
          maxHp: character.maxHp,
          ac: character.ac,
          strength: character.strength,
          dexterity: character.dexterity,
          constitution: character.constitution,
          intelligence: character.intelligence,
          wisdom: character.wisdom,
          charisma: character.charisma,
          notes: character.notes,
          tokenImageUrl: character.tokenImageUrl,
        }
      : EMPTY_CHARACTER,
  );
  const [tokenFile, setTokenFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [tokenOptions, setTokenOptions] = useState<BundledTokenOption[]>([]);
  const [tokenLibraryError, setTokenLibraryError] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const resolvedTokenUrl = useBundledAssetUrl(values.tokenImageUrl, 'tokens');

  useEffect(() => {
    let active = true;
    getBundledTokenOptions()
      .then((options) => {
        if (active) setTokenOptions(options);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setTokenLibraryError(
          loadError instanceof Error
            ? loadError.message
            : 'Não foi possível carregar a biblioteca de tokens.',
        );
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!tokenFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(tokenFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [tokenFile]);

  function updateValue<K extends keyof CharacterInput>(
    key: K,
    value: CharacterInput[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      const uploadedImage = tokenFile
        ? await uploadTokenImage(token, tokenFile)
        : null;
      const tokenImageUrl = uploadedImage?.url ?? values.tokenImageUrl.trim();
      const payload = { ...values, tokenImageUrl };
      const characterId = character?.id ?? character?._id;
      const saved = characterId
        ? await updateCharacter(token, characterId, payload)
        : await createCharacter(token, payload);
      onSaved(saved);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível salvar a ficha.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="character-sheet-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        aria-labelledby="character-sheet-title"
        aria-modal="true"
        className="character-sheet"
        role="dialog"
      >
        <button
          aria-label="Fechar ficha"
          className="character-sheet-close"
          disabled={isSaving}
          onClick={onClose}
          type="button"
        >
          ×
        </button>
        <span className="eyebrow">FICHA DE AVENTUREIRO</span>
        <h2 id="character-sheet-title">
          {character ? 'Editar personagem' : 'Criar personagem'}
        </h2>

        <form className="character-sheet-form" onSubmit={handleSubmit}>
          <div className="character-form-grid">
            <label>
              Nome
              <input
                maxLength={80}
                onChange={(event) => updateValue('name', event.target.value)}
                required
                value={values.name}
              />
            </label>
            <label>
              Raça
              <input
                maxLength={80}
                onChange={(event) => updateValue('race', event.target.value)}
                value={values.race}
              />
            </label>
            <label>
              Classe
              <input
                maxLength={80}
                onChange={(event) => updateValue('class', event.target.value)}
                required
                value={values.class}
              />
            </label>
            <label>
              Nível
              <input
                max={20}
                min={1}
                onChange={(event) => updateValue('level', Number(event.target.value))}
                required
                type="number"
                value={values.level}
              />
            </label>
            <label>
              HP atual
              <input
                max={100000}
                min={0}
                onChange={(event) => updateValue('hp', Number(event.target.value))}
                required
                type="number"
                value={values.hp}
              />
            </label>
            <label>
              HP máximo
              <input
                max={100000}
                min={1}
                onChange={(event) => updateValue('maxHp', Number(event.target.value))}
                required
                type="number"
                value={values.maxHp}
              />
            </label>
            <label>
              Classe de Armadura
              <input
                max={100}
                min={0}
                onChange={(event) => updateValue('ac', Number(event.target.value))}
                required
                type="number"
                value={values.ac}
              />
            </label>
          </div>

          <fieldset className="character-abilities">
            <legend>Atributos</legend>
            <div className="character-form-grid">
              {ABILITIES.map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    max={30}
                    min={1}
                    onChange={(event) => updateValue(key, Number(event.target.value))}
                    required
                    type="number"
                    value={values[key]}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <label>
            Token da biblioteca
            <select
              onChange={(event) => {
                setTokenFile(null);
                updateValue('tokenImageUrl', event.target.value);
              }}
              value={
                tokenOptions.some((option) => option.path === values.tokenImageUrl)
                  ? values.tokenImageUrl
                  : ''
              }
            >
              <option value="">Selecione um token</option>
              {tokenOptions.map((option) => (
                <option key={option.path} value={option.path}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          {tokenLibraryError && (
            <p className="character-form-error" role="alert">
              {tokenLibraryError}
            </p>
          )}
          <label>
            Token da ficha
            <input
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => setTokenFile(event.target.files?.[0] ?? null)}
              type="file"
            />
          </label>
          <label>
            URL do token (opcional)
            <input
              maxLength={2048}
              onChange={(event) => updateValue('tokenImageUrl', event.target.value)}
              placeholder="Use uma imagem existente ou envie um arquivo"
              value={values.tokenImageUrl}
            />
          </label>
          {(previewUrl || values.tokenImageUrl) && (
            <img
              alt={`Prévia do token de ${values.name || 'personagem'}`}
              className="character-token-preview"
              src={previewUrl ?? resolvedTokenUrl}
            />
          )}
          <label>
            Notas
            <textarea
              maxLength={5000}
              onChange={(event) => updateValue('notes', event.target.value)}
              rows={4}
              value={values.notes}
            />
          </label>

          {error && <p className="character-form-error" role="alert">{error}</p>}
          <div className="character-sheet-actions">
            <button
              className="button button-secondary"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              Cancelar
            </button>
            <button className="button button-primary" disabled={isSaving} type="submit">
              {isSaving ? 'Salvando...' : 'Salvar ficha'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
