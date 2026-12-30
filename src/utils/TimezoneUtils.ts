import type { LangMode, ScheduleSlot, TimezoneKey } from '../types/data'

export const TIMEZONE_OFFSETS: Record<TimezoneKey, number> = {
  WIB: 7,
  WITA: 8,
  WIT: 9,
  UTC: 0,
}

export const TIMEZONE_LIST: TimezoneKey[] = ['WIB', 'WITA', 'WIT', 'UTC']

const DAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

export interface ConvertedScheduleTime {
  timeLabel: string
  dayLabel: string
  shiftedDayOfWeek: number
}

export function convertWibSlotTime(
  slot: ScheduleSlot,
  targetTz: TimezoneKey,
  lang: LangMode
): ConvertedScheduleTime {
  const [hStr, mStr] = slot.timeWib.split(':')
  const baseH = Number(hStr) || 0
  const baseM = Number(mStr) || 0

  const deltaHours = TIMEZONE_OFFSETS[targetTz] - 7
  let totalMinutes = baseH * 60 + baseM + deltaHours * 60
  let dayShift = 0

  while (totalMinutes < 0) {
    totalMinutes += 24 * 60
    dayShift -= 1
  }
  while (totalMinutes >= 24 * 60) {
    totalMinutes -= 24 * 60
    dayShift += 1
  }

  const shiftedDayOfWeek = (((slot.dayOfWeek + dayShift) % 7) + 7) % 7
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0')
  const mm = String(totalMinutes % 60).padStart(2, '0')
  const dayNames = lang === 'id' ? DAY_NAMES_ID : DAY_NAMES_EN

  return {
    timeLabel: `${hh}:${mm} ${targetTz}`,
    dayLabel: dayNames[shiftedDayOfWeek],
    shiftedDayOfWeek,
  }
}

export interface NextStreamCountdown {
  isLiveNow: boolean
  nextSlot: ScheduleSlot | null
  days: number
  hours: number
  minutes: number
  seconds: number
  wibHourDecimal: number
}

export function computeNextStreamCountdown(
  slots: ScheduleSlot[],
  now: Date = new Date()
): NextStreamCountdown {
  // Convert current UTC time to WIB (UTC+7)
  const utcMs = now.getTime()
  const wibMs = utcMs + 7 * 3600 * 1000
  const wibDate = new Date(wibMs)

  const curDay = wibDate.getUTCDay()
  const curHour = wibDate.getUTCHours()
  const curMin = wibDate.getUTCMinutes()
  const curSec = wibDate.getUTCSeconds()
  const curWeekSec = curDay * 86400 + curHour * 3600 + curMin * 60 + curSec
  const wibHourDecimal = curHour + curMin / 60

  let bestSlot: ScheduleSlot | null = null
  let minDiffSec = Number.POSITIVE_INFINITY
  let isLiveNow = false

  for (const slot of slots) {
    const [hStr, mStr] = slot.timeWib.split(':')
    const startWeekSec = slot.dayOfWeek * 86400 + Number(hStr) * 3600 + Number(mStr) * 60
    const durationSec = Math.round(slot.durationHours * 3600)

    const elapsed = ((curWeekSec - startWeekSec) + 7 * 86400) % (7 * 86400)
    if (elapsed >= 0 && elapsed < durationSec) {
      isLiveNow = true
      bestSlot = slot
      minDiffSec = 0
      break
    }

    let diff = startWeekSec - curWeekSec
    if (diff <= 0) diff += 7 * 86400
    if (diff < minDiffSec) {
      minDiffSec = diff
      bestSlot = slot
    }
  }

  const days = Math.floor(minDiffSec / 86400)
  const hours = Math.floor((minDiffSec % 86400) / 3600)
  const minutes = Math.floor((minDiffSec % 3600) / 60)
  const seconds = Math.floor(minDiffSec % 60)

  return {
    isLiveNow,
    nextSlot: bestSlot,
    days,
    hours,
    minutes,
    seconds,
    wibHourDecimal,
  }
}
