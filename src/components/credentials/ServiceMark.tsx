import {
  siApple, siAsana, siAtlassian, siBitbucket, siBluesky, siCloudflare, siDiscord, siDropbox,
  siEbay, siFacebook, siFigma, siGitlab, siGithub, siGoogle, siGooglecloud, siGooglechrome,
  siGmail, siIcloud, siInstagram, siJira, siLinear, siMastodon, siMedium, siMeta, siNetflix,
  siNetlify, siNotion, siPaypal, siPinterest, siQuora, siReddit, siRoblox, siShopify, siSignal,
  siSnapchat, siSpotify, siSteam, siStripe, siTelegram, siThreads, siTiktok, siTrello, siTwitch,
  siTumblr, siVercel, siVimeo, siVk, siWechat, siWhatsapp, siWordpress, siX, siYoutube, siZoom,
  type SimpleIcon,
} from "simple-icons";
import { KeyRound } from "lucide-react";

type Brand = { names: string[]; domains: string[]; icon: Pick<SimpleIcon, "title" | "slug" | "hex" | "path"> };

const linkedInIcon = {
  title: "LinkedIn",
  slug: "linkedin",
  hex: "0A66C2",
  path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.35V9h3.414v1.561h.049c.476-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM7.119 20.452H3.554V9h3.565v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
} satisfies Brand["icon"];

const brands: Brand[] = [
  { names: ["google cloud", "google cloud platform"], domains: ["cloud.google.com"], icon: siGooglecloud },
  { names: ["google chrome", "chrome"], domains: ["googlechrome.com"], icon: siGooglechrome },
  { names: ["gmail"], domains: ["gmail.com"], icon: siGmail },
  { names: ["icloud"], domains: ["icloud.com"], icon: siIcloud },
  { names: ["github"], domains: ["github.com"], icon: siGithub },
  { names: ["instagram"], domains: ["instagram.com"], icon: siInstagram },
  { names: ["tiktok"], domains: ["tiktok.com"], icon: siTiktok },
  { names: ["facebook"], domains: ["facebook.com", "fb.com"], icon: siFacebook },
  { names: ["meta"], domains: ["meta.com"], icon: siMeta },
  { names: ["linkedin"], domains: ["linkedin.com"], icon: linkedInIcon },
  { names: ["youtube"], domains: ["youtube.com", "youtu.be"], icon: siYoutube },
  { names: ["x", "twitter"], domains: ["x.com", "twitter.com"], icon: siX },
  { names: ["whatsapp"], domains: ["whatsapp.com", "wa.me"], icon: siWhatsapp },
  { names: ["telegram"], domains: ["telegram.org", "t.me"], icon: siTelegram },
  { names: ["discord"], domains: ["discord.com", "discord.gg"], icon: siDiscord },
  { names: ["reddit"], domains: ["reddit.com"], icon: siReddit },
  { names: ["snapchat"], domains: ["snapchat.com"], icon: siSnapchat },
  { names: ["pinterest"], domains: ["pinterest.com"], icon: siPinterest },
  { names: ["spotify"], domains: ["spotify.com"], icon: siSpotify },
  { names: ["twitch"], domains: ["twitch.tv"], icon: siTwitch },
  { names: ["threads"], domains: ["threads.net"], icon: siThreads },
  { names: ["bluesky"], domains: ["bsky.app"], icon: siBluesky },
  { names: ["mastodon"], domains: ["mastodon.social"], icon: siMastodon },
  { names: ["signal"], domains: ["signal.org"], icon: siSignal },
  { names: ["wechat"], domains: ["wechat.com", "weixin.qq.com"], icon: siWechat },
  { names: ["tumblr"], domains: ["tumblr.com"], icon: siTumblr },
  { names: ["vimeo"], domains: ["vimeo.com"], icon: siVimeo },
  { names: ["medium"], domains: ["medium.com"], icon: siMedium },
  { names: ["quora"], domains: ["quora.com"], icon: siQuora },
  { names: ["vk", "vkontakte"], domains: ["vk.com"], icon: siVk },
  { names: ["google"], domains: ["google.com"], icon: siGoogle },
  { names: ["apple"], domains: ["apple.com"], icon: siApple },
  { names: ["netflix"], domains: ["netflix.com"], icon: siNetflix },
  { names: ["steam"], domains: ["steampowered.com", "steamcommunity.com"], icon: siSteam },
  { names: ["roblox"], domains: ["roblox.com"], icon: siRoblox },
  { names: ["zoom"], domains: ["zoom.us"], icon: siZoom },
  { names: ["paypal"], domains: ["paypal.com"], icon: siPaypal },
  { names: ["ebay"], domains: ["ebay.com"], icon: siEbay },
  { names: ["figma"], domains: ["figma.com"], icon: siFigma },
  { names: ["wordpress"], domains: ["wordpress.com", "wordpress.org"], icon: siWordpress },
  { names: ["shopify"], domains: ["shopify.com"], icon: siShopify },
  { names: ["notion"], domains: ["notion.so", "notion.site"], icon: siNotion },
  { names: ["dropbox"], domains: ["dropbox.com"], icon: siDropbox },
  { names: ["vercel"], domains: ["vercel.com"], icon: siVercel },
  { names: ["cloudflare"], domains: ["cloudflare.com"], icon: siCloudflare },
  { names: ["stripe"], domains: ["stripe.com"], icon: siStripe },
  { names: ["linear"], domains: ["linear.app"], icon: siLinear },
  { names: ["trello"], domains: ["trello.com"], icon: siTrello },
  { names: ["asana"], domains: ["asana.com"], icon: siAsana },
  { names: ["jira"], domains: ["atlassian.net", "jira.com"], icon: siJira },
  { names: ["bitbucket"], domains: ["bitbucket.org"], icon: siBitbucket },
  { names: ["gitlab"], domains: ["gitlab.com"], icon: siGitlab },
  { names: ["netlify"], domains: ["netlify.com"], icon: siNetlify },
  { names: ["atlassian"], domains: ["atlassian.com"], icon: siAtlassian },
];

function normalizeName(name: string) {
  return ` ${name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
}

function getHost(website: string) {
  if (!website.trim()) return "";
  try {
    return new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(website) ? website : `https://${website}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function brandColor(hex: string) {
  // Dark monochrome logos disappear against the vault background.
  const color = parseInt(hex, 16);
  const brightness = 0.299 * (color >> 16) + 0.587 * ((color >> 8) & 255) + 0.114 * (color & 255);
  return brightness < 70 ? "#f1f5f9" : `#${hex}`;
}

export function ServiceMark({ name, website, className }: { name: string; website: string; className: string }) {
  const normalizedName = normalizeName(name);
  const host = getHost(website);
  const brand = brands.find(({ domains }) => domains.some((domain) => host === domain || host.endsWith(`.${domain}`)))
    ?? brands.find(({ names }) => names.some((alias) => normalizedName.includes(` ${alias} `)));

  return <span className={`grid shrink-0 place-items-center rounded-xl border border-cova-border bg-cova-bg/80 text-cova-textSecondary ${className}`}>
    {brand ? <svg viewBox="0 0 24 24" className="h-5 w-5" style={{ color: brandColor(brand.icon.hex) }} role="img" aria-label={`${brand.icon.title} logo`}><path fill="currentColor" d={brand.icon.path}/></svg> : <KeyRound size={18} aria-hidden="true"/>}
  </span>;
}
