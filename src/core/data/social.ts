// Only owner-confirmed public contact links belong here. The email action is named in each locale.
// An entry with `copy` instead of `href` is not a link: its button copies that text (Discord friend links expire after
// seven days, so the owner gives the username instead; added 2026-11-29 at the owner's request).
export const socialLinks = [
  { key: "github", label: "GitHub", icon: "tabler:brand-github", href: "https://github.com/laozhej" },
  { key: "steam", label: "Steam", icon: "tabler:brand-steam", href: "https://steamcommunity.com/id/asahiarataki" },
  { key: "email", icon: "tabler:mail", href: "mailto:lzwd2006@icloud.com" },
  { key: "instagram", label: "Instagram", icon: "tabler:brand-instagram", href: "https://www.instagram.com/definitearataki/" },
  { key: "x", label: "X", icon: "tabler:brand-x", href: "https://x.com/iandodgehash335" },
  { key: "discord", label: "Discord", icon: "tabler:brand-discord", copy: "jiuzhea" },
] as const;
