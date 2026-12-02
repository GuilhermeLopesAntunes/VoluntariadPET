import {
  Cat,
  Dog,
  Heart,
  HeartHandshake,
  Home,
  PawPrint,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react'

const ICON_MAP = {
  paw: PawPrint,
  heart: Heart,
  handshake: HeartHandshake,
  shield: ShieldCheck,
  dog: Dog,
  cat: Cat,
  sparkles: Sparkles,
  home: Home,
  star: Star,
}

export function BrandLogoIcon({
  iconName = 'paw',
  customLogoUrl = null,
  className = 'h-5 w-5',
}) {
  if (customLogoUrl) {
    return (
      <img
        src={customLogoUrl}
        alt=""
        aria-hidden="true"
        className="h-full w-full object-cover"
      />
    )
  }

  const IconComp = ICON_MAP[iconName] || PawPrint
  return <IconComp className={className} aria-hidden="true" />
}
