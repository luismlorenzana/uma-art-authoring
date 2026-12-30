/** Historical paths and saved filters cannot reopen retired studies or direct media. */
const legacySections = new Set([
  'portraits', 'dialogue-portraits', 'profile-crops', 'emotes', 'outfit-portraits',
  'outfit-expressions', 'portrait-pixels', 'dialogue-expressions', 'legacy-portraits', 'portrait-data',
])
const filters = ['view', 'tab', 'section', 'category', 'filter', 'collection']

export function retiredRole(value: string) {
  const role = value.trim().toLowerCase().replaceAll('_', '-')
  return legacySections.has(role.split('.')[0]!) ||
    /^(?:duos?|(?:(?:character|combat|battle|actor|hero|enemy|static|complete|animated|walk|walking|pixel|native|movement|category|field|map|overworld|npc|unit)-)?sprites?)(?:[-.].*)?$/.test(role)
}

export function retiredRoute(pathname: string, search: URLSearchParams) {
  let decoded
  try { decoded = decodeURIComponent(pathname) } catch { return true }
  const parts = decoded.toLowerCase().split(/[\\/]/).filter(Boolean)
  if (parts.some(retiredRole)) return true
  if (filters.some(key => search.getAll(key).some(retiredRole))) return true
  return parts.includes('categories') && parts.some(part => ['pairs', 'partner-splashes', 'shared-pairs'].includes(part))
}
