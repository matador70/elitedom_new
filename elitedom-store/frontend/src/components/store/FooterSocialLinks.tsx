import facebook from "@/assets/social/facebook.svg";
import instagram from "@/assets/social/instagram.svg";
import tiktok from "@/assets/social/tiktok.svg";
import x from "@/assets/social/x.svg";
import youtube from "@/assets/social/youtube.svg";
import type { StoreLocale } from "@/components/store/StoreHeader";

const networks = [
  { label: "X", icon: x, href: import.meta.env.VITE_SOCIAL_X_URL },
  { label: "Instagram", icon: instagram, href: import.meta.env.VITE_SOCIAL_INSTAGRAM_URL },
  { label: "Facebook", icon: facebook, href: import.meta.env.VITE_SOCIAL_FACEBOOK_URL },
  { label: "YouTube", icon: youtube, href: import.meta.env.VITE_SOCIAL_YOUTUBE_URL },
  { label: "TikTok", icon: tiktok, href: import.meta.env.VITE_SOCIAL_TIKTOK_URL },
] as const;

function socialUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function FooterSocialLinks({ locale }: { locale: StoreLocale }) {
  const arabic = locale === "ar";
  const unavailable = arabic ? "الرابط غير متاح حاليًا" : "Link not available yet";
  const channels = networks.map(network => ({ ...network, href: socialUrl(network.href) }));

  return (
    <div className="el-footer-social" role="group" aria-label={arabic ? "قنوات التواصل الاجتماعي" : "Social media channels"}>
      <span className="el-footer-social__label">{arabic ? "تابعنا" : "Follow us"}</span>
      <div className="el-footer-social__items">
        {channels.map(network => network.href ? (
          <a key={network.label} href={network.href} aria-label={network.label} target="_blank" rel="noopener noreferrer">
            <img alt="" aria-hidden="true" src={network.icon} width={44} height={44} />
          </a>
        ) : (
          <span key={network.label} role="img" aria-label={`${network.label}: ${unavailable}`} title={`${network.label}: ${unavailable}`}>
            <img alt="" aria-hidden="true" src={network.icon} width={44} height={44} />
          </span>
        ))}
      </div>
      {channels.every(network => !network.href) && (
        <span className="el-footer-social__note">{arabic ? "الروابط قريبًا" : "Links coming soon"}</span>
      )}
    </div>
  );
}
