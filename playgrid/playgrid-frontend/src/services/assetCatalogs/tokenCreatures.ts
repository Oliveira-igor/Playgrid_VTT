const assets = import.meta.glob<string>(
  '../../assets/tokens/Creatures/**/*.{png,jpg,jpeg,webp}',
  { eager: true, query: '?url', import: 'default' },
);

export default assets;
