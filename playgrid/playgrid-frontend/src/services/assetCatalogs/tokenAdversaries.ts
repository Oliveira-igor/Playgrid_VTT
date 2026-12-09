const assets = import.meta.glob<string>(
  '../../assets/tokens/Adversaries/**/*.{png,jpg,jpeg,webp}',
  { eager: true, query: '?url', import: 'default' },
);

export default assets;
