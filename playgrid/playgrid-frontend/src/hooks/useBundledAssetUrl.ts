import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../services/assetLibrary';

type AssetCategory = 'maps' | 'tokens';

export function useBundledAssetUrl(
  source: string,
  category: AssetCategory,
): string {
  const [resolvedSource, setResolvedSource] = useState(source);

  useEffect(() => {
    let active = true;
    setResolvedSource(source);

    resolveAssetUrl(source, category)
      .then((resolved) => {
        if (active) setResolvedSource(resolved);
      })
      .catch((error: unknown) => {
        console.error('Não foi possível carregar o asset local.', error);
      });

    return () => {
      active = false;
    };
  }, [category, source]);

  return resolvedSource;
}
