const assets = import.meta.glob<string>(
  '../../assets/tokens/Adventurers/**/*.{png,jpg,jpeg,webp}',
  { eager: true, query: '?url', import: 'default' },
);

export default assets;
