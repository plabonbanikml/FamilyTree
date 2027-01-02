export function buildLocationUri(lat, lng) {
  if (typeof lat !== "number" || typeof lng !== "number" || Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }
  const latStr = lat.toFixed(6);
  const lngStr = lng.toFixed(6);
  const template = process.env.NEXT_PUBLIC_SELF_HOSTED_MAP_URL || "";
  if (template && template.includes("{lat}") && template.includes("{lng}")) {
    return template
      .replaceAll("{lat}", encodeURIComponent(latStr))
      .replaceAll("{lng}", encodeURIComponent(lngStr));
  }
  return `geo:${latStr},${lngStr}?q=${latStr},${lngStr}`;
}
