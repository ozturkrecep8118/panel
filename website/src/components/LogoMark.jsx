import { assetUrl } from '../api';

function LogoMark({ size = 38, src, alt = 'Logo', className = '' }) {
  if (src) {
    return <img src={assetUrl(src)} alt={alt} width={size} height={size} className={`brand-logo-img ${className}`.trim()} style={{ width: size, height: size, objectFit: 'contain', borderRadius: 10, display: 'block' }} />;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="salifyLogoBg" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--primary, #6366f1)" />
          <stop offset="1" stopColor="var(--secondary, #06b6d4)" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" rx="48" fill="url(#salifyLogoBg)" />
      <path
        d="M128 67C120 58 109 54 96 54C76 54 62 65 62 81C62 99 77 105 96 110C110 114 118 118 118 127C118 136 109 142 96 142C84 142 74 137 67 128L56 142C66 154 80 160 96 160C119 160 134 147 134 128C134 109 119 102 100 97C86 93 78 89 78 81C78 73 85 69 96 69C105 69 113 72 119 79L128 67Z"
        fill="#fff"
      />
    </svg>
  );
}

export default LogoMark;
