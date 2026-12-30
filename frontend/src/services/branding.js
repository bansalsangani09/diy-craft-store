// Project the old demo copy at the presentation boundary; never migrate stored records.
export function brandedCopy(value) {
  if (typeof value === "string") return value.replace(/Craft (?:&(?:amp;)?|and) Create/gi, "Hunarloom");
  if (Array.isArray(value)) return value.map(brandedCopy);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, field]) =>
    [key, /^(displayName|title|body|text|question|answer|heading|subheading|description|alt|ctaLabel|announcement|seo|imageDesktop|imageMobile)$/.test(key)
      ? brandedCopy(field) : field]
  ));
}
