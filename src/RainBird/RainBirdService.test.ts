import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RainBirdService } from './RainBirdService.js'

/** A service with a controller that answers, and a count of how often its clock is read */
function service() {
  const rainbird = new RainBirdService({
    address: '127.0.0.1',
    password: 'test',
    showRequestResponse: false,
    syncTime: true,
  })
  const getControllerDate = vi.fn(async () => {
    const now = new Date()
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    }
  })
  Object.assign((rainbird as any)._client, {
    getModelAndVersion: async () => ({ modelNumber: 7, modelName: 'ESP-Me', version: '1.0' }),
    getSerialNumber: async () => ({ serialNumber: 'S1' }),
    getAvailableZones: async () => ({
      zones: [1],
    }),
    getIrrigationState: async () => ({ irrigationState: true }),
    getControllerDate,
    getControllerTime: async () => {
      const now = new Date()
      return {
        hour: now.getHours(),
        minute: now.getMinutes(),
        second: now.getSeconds(),
      }
    },
  })
  const updateStatus = vi.spyOn(rainbird as any, 'updateStatus').mockResolvedValue(undefined)
  return { rainbird, getControllerDate, updateStatus }
}

describe('init with syncTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('checks the clock once an hour, also when earlier tries of init failed', async () => {
    const { rainbird, getControllerDate, updateStatus } = service()
    updateStatus.mockRejectedValueOnce(new Error('busy')).mockRejectedValueOnce(new Error('busy'))

    await expect(rainbird.init()).rejects.toThrow('busy')
    await expect(rainbird.init()).rejects.toThrow('busy')
    await rainbird.init()
    getControllerDate.mockClear()

    await vi.advanceTimersByTimeAsync(3 * 3600 * 1000)

    expect(getControllerDate).toHaveBeenCalledTimes(3)
  })
})
