const storeUrls = [
  "https://apps.apple.com/in/app/hitchens-ai-dating-coach/id6835961158",
  "https://play.google.com/store/apps/details?id=com.hitchens.dating",
];

export default function HitchensDescription({ description }: { description: string }) {
  const parts = description.split(new RegExp(`(${storeUrls.map(url => url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g"));
  return <>{parts.map((part, index) => storeUrls.includes(part)
    ? <a key={index} href={part} target="_blank" rel="noopener noreferrer">{part}</a>
    : part)}</>;
}
