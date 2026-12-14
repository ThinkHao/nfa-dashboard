type EDCEntityRecord = Record<string, unknown>

export type EDCEntityOptionGroup = EDCEntityRecord & {
  id: number
  edc_option_key: string
  entity_ids: number[]
  sn: string
}

type EDCEntityOptionAccumulator = {
  entity: EDCEntityRecord
  key: string
  entityIDs: number[]
  serialNumbers: string[]
}

function textValue(entity: EDCEntityRecord, field: string): string {
  return String(entity[field] ?? '').trim()
}

function entityGroupKey(entity: EDCEntityRecord): string {
  return JSON.stringify([
    textValue(entity, 'alias'),
    textValue(entity, 'display_name'),
    textValue(entity, 'edc_name'),
    textValue(entity, 'region'),
    textValue(entity, 'cp'),
    textValue(entity, 'entity_type'),
    textValue(entity, 'src_region'),
    textValue(entity, 'dst_region'),
  ])
}

export function groupEDCEntityOptions(items: unknown[]): EDCEntityOptionGroup[] {
  const groups = new Map<string, EDCEntityOptionAccumulator>()

  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    const entity = item as EDCEntityRecord
    const id = Number(entity.id)
    if (!Number.isFinite(id) || id <= 0) continue

    const key = entityGroupKey(entity)
    const existing = groups.get(key)
    const sn = textValue(entity, 'sn')
    if (existing) {
      if (!existing.entityIDs.includes(id)) existing.entityIDs.push(id)
      if (sn && !existing.serialNumbers.includes(sn)) existing.serialNumbers.push(sn)
      continue
    }

    groups.set(key, {
      entity: { ...entity, id },
      key,
      entityIDs: [id],
      serialNumbers: sn ? [sn] : [],
    })
  }

  return Array.from(groups.values()).map(({ entity, key, entityIDs, serialNumbers }) => ({
    ...entity,
    id: Number(entity.id),
    edc_option_key: key,
    entity_ids: entityIDs,
    sn: serialNumbers.join(' / '),
  }))
}

export function expandEDCEntityIDs(ids: unknown[], options: unknown[]): number[] {
  const groupIDsByID = new Map<number, number[]>()
  for (const option of options) {
    if (!option || typeof option !== 'object') continue
    const entityIDs = (option as Record<string, unknown>).entity_ids
    if (!Array.isArray(entityIDs)) continue
    const validIDs = entityIDs.map(Number).filter((id) => Number.isFinite(id) && id > 0)
    for (const id of validIDs) groupIDsByID.set(id, validIDs)
  }

  const expanded: number[] = []
  const seen = new Set<number>()
  for (const rawID of ids) {
    const id = Number(rawID)
    if (!Number.isFinite(id) || id <= 0) continue
    for (const groupedID of groupIDsByID.get(id) || [id]) {
      if (seen.has(groupedID)) continue
      seen.add(groupedID)
      expanded.push(groupedID)
    }
  }
  return expanded
}
