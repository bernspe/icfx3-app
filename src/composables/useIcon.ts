import overrides from '../data/icon-overrides.json'

const IMAGESERVER = import.meta.env.VITE_IMAGESERVER ?? 'https://storage.googleapis.com/icfx_imageserver/icfx-image-server'

/** Runtime cache for LLM-suggested icons (session-scoped, not persisted). */
const dynamicIcons: Record<string, string> = {}

export type ResolvedIcon =
  | { type: 'icf';     url: string }
  | { type: 'iconify'; name: string }
  | { type: 'svg';     content: string }
  | { type: 'url';     url: string }
  | null

/** Recursively fill missing icon fields: static overrides → LLM cache → undefined.
 *  icf:-codes are left as-is so IcfxSunburstV2's normalizeIcon handles them as vector icons.
 *  Call fetchIconSuggestions() first to populate dynamicIcons for any questionnaire. */
export function resolveNodeIcons<T extends { id?: string; icon?: string; children?: T[] }>(node: T): T {
  const id = node.id
  return {
    ...node,
    icon: node.icon
      ?? (id ? (overrides as Record<string, string>)[id] : undefined)
      ?? (id ? dynamicIcons[id] : undefined),
    children: node.children?.map(resolveNodeIcons),
  }
}

type SparseNode = { id?: string; label?: string; question?: string; icfCode?: string; icon?: string; children?: SparseNode[] }

/** Walk a node tree and collect nodes with no icon in static or dynamic overrides. */
function collectMissing(nodes: SparseNode[]): Array<{ id: string; label: string; question?: string; icfCode?: string }> {
  const result: ReturnType<typeof collectMissing> = []
  function walk(n: SparseNode) {
    const id = n.id
    if (id && !n.icon && !(overrides as Record<string, string>)[id] && !dynamicIcons[id])
      result.push({ id, label: n.label ?? '', question: n.question, icfCode: n.icfCode })
    n.children?.forEach(walk)
  }
  nodes.forEach(walk)
  return result
}

/** Fetch LLM-suggested icons for nodes missing from both static and dynamic overrides.
 *  Results are cached in dynamicIcons (session) and server-side (persistent JSON).
 *  Safe to call multiple times — only uncached nodes trigger an LLM call. */
export async function fetchIconSuggestions(sections: SparseNode[]): Promise<void> {
  const missing = collectMissing(sections)
  if (missing.length === 0) return
  try {
    const res = await fetch('/php/suggest_icons.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nodes: missing }),
    })
    if (!res.ok) return
    const data: Record<string, string> = await res.json()
    Object.assign(dynamicIcons, data)
  } catch { /* network errors are silently ignored — ? fallback stays */ }
}

export function resolveIcon(icon: string | undefined | null): ResolvedIcon {
  if (!icon) return null
  if (icon.startsWith('icf:')) {
    const code = icon.slice(4)
    return { type: 'icf', url: `${IMAGESERVER}/icf-pics/${code}.jpg` }
  }
  if (icon.startsWith('svg:')) return { type: 'svg', content: icon.slice(4) }
  if (icon.startsWith('https://') || icon.startsWith('http://')) return { type: 'url', url: icon }
  // {iconset}:{name}
  if (icon.includes(':')) return { type: 'iconify', name: icon }
  return null
}
