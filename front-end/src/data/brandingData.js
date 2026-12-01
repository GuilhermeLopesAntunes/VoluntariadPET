import { DEFAULT_BRAND_COLOR } from '../theme'

export const BRAND_ICON_OPTIONS = [
  { id: 'paw', label: 'Patinha' },
  { id: 'heart', label: 'Coração' },
  { id: 'handshake', label: 'Acolhimento' },
  { id: 'shield', label: 'Proteção' },
  { id: 'dog', label: 'Cão' },
  { id: 'cat', label: 'Gato' },
  { id: 'sparkles', label: 'Esperança' },
  { id: 'home', label: 'Lar' },
  { id: 'star', label: 'Estrela' },
]

export const BRAND_COLOR_PALETTES = [
  { id: 'esmeralda', label: 'Esmeralda (Padrão)', hex: '#047857' },
  { id: 'oceano', label: 'Azul Oceano', hex: '#0369a1' },
  { id: 'violeta', label: 'Violeta Acolhedor', hex: '#6d28d9' },
  { id: 'terracota', label: 'Terracota Quente', hex: '#c2410c' },
  { id: 'framboesa', label: 'Rosa Framboesa', hex: '#be185d' },
  { id: 'ambar', label: 'Âmbar Dourado', hex: '#b45309' },
  { id: 'floresta', label: 'Verde Floresta', hex: '#15803d' },
  { id: 'indigo', label: 'Índigo Real', hex: '#4338ca' },
]

export const DEFAULT_BRANDING_CONFIG = {
  id: 'branding-main',
  ongName: 'VoluntariadPET',
  primaryColor: DEFAULT_BRAND_COLOR,
  iconName: 'paw',
  customLogoUrl: null,
  heroTitle: 'Adote, acolha ou apadrinhe.',
  heroSubtitle:
    'Proteção animal com selo sanitário e prestação de contas em tempo real.',
  pixKey: '12.345.678/0001-90',
  cityState: 'Montes Claros/MG',
}
