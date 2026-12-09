import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createMap, uploadMapImage } from '../../api';
import type { MapDetails } from '../../api';
import './UploadModal.scss';

interface UploadMapModalProps {
  campaignId: string;
  token: string;
  onClose: () => void;
  onCreated: (map: MapDetails) => void;
}

const MAX_MAP_SIZE = 15 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export default function UploadMapModal({
  campaignId,
  token,
  onClose,
  onCreated,
}: UploadMapModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [width, setWidth] = useState(1000);
  const [height, setHeight] = useState(1000);
  const [gridSize, setGridSize] = useState(50);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleFileChange(selected: File | undefined) {
    setError('');
    if (!selected) {
      setFile(null);
      return;
    }
    if (!IMAGE_TYPES.has(selected.type)) {
      setError('Selecione uma imagem PNG, JPG ou WEBP.');
      setFile(null);
      return;
    }
    if (selected.size > MAX_MAP_SIZE) {
      setError('A imagem do mapa deve ter no máximo 15 MB.');
      setFile(null);
      return;
    }
    setFile(selected);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!file) {
      setError('Selecione a imagem do mapa.');
      return;
    }

    setIsSaving(true);
    try {
      const uploaded = await uploadMapImage(token, file);
      const createdMap = await createMap(token, campaignId, {
        name: name.trim(),
        description: description.trim() || null,
        imageUrl: uploaded.url,
        width,
        height,
        gridSize,
      });
      onCreated(createdMap);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível enviar o mapa.',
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
        aria-labelledby="upload-map-title"
        aria-modal="true"
        className="upload-modal"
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
        <span className="eyebrow">CENÁRIO DA AVENTURA</span>
        <h2 id="upload-map-title">Adicionar mapa</h2>
        <p>Envie uma imagem e defina as dimensões do tabuleiro.</p>

        <form className="upload-modal-form" onSubmit={handleSubmit}>
          <label htmlFor="map-name">Nome do mapa</label>
          <input
            id="map-name"
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />

          <label htmlFor="map-description">Descrição</label>
          <textarea
            id="map-description"
            maxLength={500}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            value={description}
          />

          <label className="upload-file-picker" htmlFor="map-image">
            {file ? file.name : 'Selecionar imagem do mapa'}
            <input
              accept="image/png,image/jpeg,image/webp"
              id="map-image"
              onChange={(event) => handleFileChange(event.target.files?.[0])}
              type="file"
            />
          </label>

          {previewUrl && (
            <img className="upload-image-preview map-image-preview" src={previewUrl} alt="Prévia do mapa" />
          )}

          <div className="upload-dimensions">
            <label>
              Largura (px)
              <input
                max={10000}
                min={1}
                onChange={(event) => setWidth(Number(event.target.value))}
                required
                type="number"
                value={width}
              />
            </label>
            <label>
              Altura (px)
              <input
                max={10000}
                min={1}
                onChange={(event) => setHeight(Number(event.target.value))}
                required
                type="number"
                value={height}
              />
            </label>
            <label>
              Grade (px)
              <input
                max={512}
                min={1}
                onChange={(event) => setGridSize(Number(event.target.value))}
                required
                type="number"
                value={gridSize}
              />
            </label>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary upload-submit" disabled={isSaving} type="submit">
            {isSaving ? 'Enviando mapa...' : 'Enviar e salvar mapa'}
          </button>
        </form>
      </section>
    </div>
  );
}
