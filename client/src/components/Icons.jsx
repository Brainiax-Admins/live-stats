const FACTION_ICONS = {
  bullz: "/icons/bullz.png",
  titans: "/icons/titans.png",
  markhors: "/icons/markhors.png",
  elites: "/icons/elites.png",
};

export function FactionIcon({ theme }) {
  return <img src={FACTION_ICONS[theme] || FACTION_ICONS.titans} alt="" />;
}

export function LeadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="3.4" fill="currentColor" />
      <path d="M5.5 19.2c.8-3.6 3.2-5.4 6.5-5.4s5.7 1.8 6.5 5.4" fill="currentColor" />
    </svg>
  );
}

export function AvatarIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="12" r="5" fill="currentColor" />
      <path d="M6.5 26c1.4-5.2 4.8-7.8 9.5-7.8s8.1 2.6 9.5 7.8" fill="currentColor" />
    </svg>
  );
}

export function LightningLeft() {
  return (
    <svg viewBox="0 0 48 72" aria-hidden="true">
      <path d="M28 2 8 38h14L16 70l26-42H28L36 2H28Z" fill="currentColor" />
    </svg>
  );
}

export function LightningRight() {
  return (
    <svg viewBox="0 0 48 72" aria-hidden="true">
      <path d="M20 2 40 38H26l6 32L6 28h14L12 2h8Z" fill="currentColor" />
    </svg>
  );
}
