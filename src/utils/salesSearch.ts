/** Gym, city, owner, or phone. A local 09… number matches the stored +251 number. */
export function salesGymMatchesQuery(
  gym: { name?: string | null; city?: string | null; owner_name?: string | null; phone?: string | null },
  rawQuery: string,
) {
  const needle = rawQuery.trim().toLowerCase();
  if (!needle) return true;
  const haystack = `${gym.name || ''} ${gym.city || ''} ${gym.owner_name || ''} ${gym.phone || ''}`.toLowerCase();
  if (haystack.includes(needle)) return true;
  const digits = needle.replace(/\D/g, '');
  if (digits.length < 3) return false;
  const phoneDigits = String(gym.phone || '').replace(/\D/g, '');
  if (!phoneDigits) return false;
  const local = digits.startsWith('0') ? digits.slice(1) : digits;
  return phoneDigits.includes(digits) || (local.length >= 3 && phoneDigits.includes(local));
}
