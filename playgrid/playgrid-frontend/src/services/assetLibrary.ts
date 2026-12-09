type AssetCategory = 'maps' | 'tokens';
type AssetCatalog = Record<string, string>;

export interface BundledTokenOption {
  path: string;
  label: string;
  previewUrl: string;
}

const tokenCatalogLoaders: Record<string, () => Promise<AssetCatalog>> = {
  Adventurers: async () => (await import('./assetCatalogs/tokenAdventurers')).default,
  Adversaries: async () => (await import('./assetCatalogs/tokenAdversaries')).default,
  Creatures: async () => (await import('./assetCatalogs/tokenCreatures')).default,
  NPCs: async () => (await import('./assetCatalogs/tokenNpcs')).default,
};

export async function getBundledTokenOptions(): Promise<BundledTokenOption[]> {
  const marker = '/assets/tokens/';
  const catalogEntries = await Promise.all(
    Object.entries(tokenCatalogLoaders).map(async ([category, load]) => ({
      category,
      catalog: await load(),
    })),
  );

  return catalogEntries
    .flatMap(({ category, catalog }) =>
      Object.entries(catalog).map(([source, previewUrl]) => {
        const markerIndex = source.toLowerCase().lastIndexOf(marker);
        const relativePath =
          markerIndex >= 0
            ? source.slice(markerIndex + marker.length)
            : `${category}/${source.split('/').pop() ?? source}`;
        const filename = relativePath.split('/').pop() ?? relativePath;
        const label = `${category} · ${filename
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')}`;

        return {
          path: `assets/tokens/${relativePath}`,
          label,
          previewUrl,
        };
      }),
    )
    .sort((left, right) => left.label.localeCompare(right.label, 'pt-BR'));
}

export async function resolveAssetUrl(
  source: string,
  category: AssetCategory,
): Promise<string> {
  const normalizedSource = decodeAssetPath(source);
  const marker = `/assets/${category}/`;
  const markerIndex = normalizedSource.toLowerCase().lastIndexOf(marker);
  const relativePath =
    markerIndex >= 0
      ? normalizedSource.slice(markerIndex + marker.length)
      : normalizedSource.replace(
          new RegExp(`^(?:\\.\\./)?assets/${category}/`, 'i'),
          '',
        );

  const catalogs = await getAssetCatalogs(category, relativePath);
  const exactMatch = catalogs
    .flatMap(Object.entries)
    .find(
      ([path]) =>
        path
          .slice(path.indexOf('/assets/') + `/assets/${category}/`.length)
          .toLowerCase() === relativePath.toLowerCase(),
    );
  const filenameOnly = !relativePath.includes('/')
    ? catalogs
        .flatMap(Object.entries)
        .filter(
          ([path]) =>
            path.split('/').pop()?.toLowerCase() === relativePath.toLowerCase(),
        )
    : [];
  const matchedEntry =
    exactMatch ?? (filenameOnly.length === 1 ? filenameOnly[0] : undefined);

  return matchedEntry ? matchedEntry[1] : source;
}

async function getAssetCatalogs(
  category: AssetCategory,
  relativePath: string,
): Promise<AssetCatalog[]> {
  if (category === 'maps') {
    return [(await import('./assetCatalogs/maps')).default];
  }

  const root = relativePath.split('/')[0];
  const loader = tokenCatalogLoaders[root];
  if (loader) return [await loader()];
  if (relativePath.includes('/')) return [];

  return Promise.all(Object.values(tokenCatalogLoaders).map((load) => load()));
}

function decodeAssetPath(source: string): string {
  let decoded = source;
  try {
    decoded = decodeURIComponent(source);
  } catch {
    decoded = source;
  }

  const withoutQuery = decoded.split(/[?#]/, 1)[0];
  return withoutQuery.replace(/\\/g, '/');
}
