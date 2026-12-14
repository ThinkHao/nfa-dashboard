import { describe, expect, it } from 'vitest'

import { expandEDCEntityIDs, groupEDCEntityOptions } from '../traffic-edc-options'

const entity = (id: number, edcName: string, sn: string, dstRegion = '山东省') => ({
  id,
  edc_name: edcName,
  display_name: edcName,
  alias: null,
  sn,
  region: '上海市',
  cp: 'B站中层长传',
  entity_type: 'transmission',
  src_region: '云立方',
  dst_region: dstRegion,
})

describe('traffic EDC options', () => {
  it('groups same-name source identities while retaining every entity ID and SN', () => {
    const options = groupEDCEntityOptions([
      entity(143, 'cs-tz-sd', 'SN-1'),
      entity(238, 'cs-tz-sd', 'SN-2'),
      entity(161, 'cs-tzb-sd', 'SN-3'),
      entity(254, 'cs-tzb-sd', 'SN-4'),
    ])

    expect(options).toHaveLength(2)
    expect(options[0]).toMatchObject({
      edc_name: 'cs-tz-sd',
      entity_ids: [143, 238],
      sn: 'SN-1 / SN-2',
    })
    expect(options[1]).toMatchObject({
      edc_name: 'cs-tzb-sd',
      entity_ids: [161, 254],
      sn: 'SN-3 / SN-4',
    })
  })

  it('keeps entities with different route dimensions in separate options', () => {
    const options = groupEDCEntityOptions([
      entity(143, 'cs-tz-sd', 'SN-1'),
      entity(238, 'cs-tz-sd', 'SN-2', '江苏省'),
    ])

    expect(options).toHaveLength(2)
  })

  it('expands a selected identity to all IDs in its visible option', () => {
    const options = groupEDCEntityOptions([
      entity(143, 'cs-tz-sd', 'SN-1'),
      entity(238, 'cs-tz-sd', 'SN-2'),
      entity(161, 'cs-tzb-sd', 'SN-3'),
    ])

    expect(expandEDCEntityIDs([238], options)).toEqual([143, 238])
    expect(expandEDCEntityIDs([143, 238, 238], options)).toEqual([143, 238])
  })
})
