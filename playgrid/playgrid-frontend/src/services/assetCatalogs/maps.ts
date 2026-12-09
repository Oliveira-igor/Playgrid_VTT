const assets = import.meta.glob<string>(
  '../../assets/maps/**/*.{png,jpg,jpeg,webp}',
  { eager: true, query: '?url', import: 'default' },
);

export default assets;
