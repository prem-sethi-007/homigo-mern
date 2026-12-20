// "wifi, Parking, WiFi" -> ['wifi', 'Parking'] (trimmed, no empties, no
// case-insensitive duplicates).
export function toList(text) {
  const seen = new Set();
  return text
    .split(',')
    .map((s) => s.trim())
    .filter((s) => {
      const key = s.toLowerCase();
      if (!s || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

// Image addresses, separated by spaces, new lines or commas. An address can
// itself contain commas (".../w_400,h_300/flat.jpg"), so a comma only separates
// when a space or another http(s) address comes after it.
export function toUrlList(text) {
  const urls = text
    .split(/,?\s+|,(?=https?:\/\/)/i)
    .map((s) => s.replace(/,+$/, ''))
    .filter(Boolean);
  return [...new Set(urls)];
}
