import { useEffect, useState } from 'react'
import { api } from '../api/client'

export interface RealtimeEvent {
  event_type: string
  entity_type: string
  entity_id: string
  summary: string
  payload?: Record<string, unknown>
  timestamp: string
}

export function useRealtimeEvents(onEvent?: (ev: RealtimeEvent) => void) {
  const [events, setEvents] = useState<RealtimeEvent[]>([])
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    let active = true
    api.getRecentEvents()
      .then((recent) => {
        if (active) setEvents(recent)
      })
      .catch(() => {})

    const source = new EventSource('/api/v1/events/stream')

    source.addEventListener('connected', () => {
      if (active) setConnected(true)
    })

    source.onopen = () => {
      if (active) setConnected(true)
    }

    source.onerror = () => {
      if (active) setConnected(false)
    }

    const eventNames = [
      'INSTITUTION_CREATED',
      'SCHOOL_CREATED',
      'DEPARTMENT_CREATED',
      'PROGRAMME_CREATED',
      'STUDENT_ADMITTED',
      'STUDENT_DELETED',
      'STUDENT_STATUS_CHANGED',
      'ADMINISTRATIVE_HOLD_ADDED',
      'ADMINISTRATIVE_HOLD_REMOVED',
      'COURSE_REGISTERED',
      'REGISTRATION_CANCELLED',
      'ASSESSMENT_RECORDED',
      'RESULT_CREATED',
      'RESULT_PUBLISHED',
      'SPECIAL_EXAM_APPLIED',
      'SPECIAL_EXAM_APPROVED',
      'SPECIAL_EXAM_REJECTED',
      'SUPPLEMENTARY_EXAM_REGISTERED',
      'PROGRESSION_EVALUATED',
      'INVOICE_ISSUED',
      'PAYMENT_RECORDED',
      'PAYMENT_VERIFIED',
      'GRADUATION_AUDIT_COMPLETED',
    ]

    const handleEvent = (e: MessageEvent) => {
      try {
        const parsed: RealtimeEvent = JSON.parse(e.data)
        setEvents((prev) => [parsed, ...prev].slice(0, 60))
        onEvent?.(parsed)
      } catch {
        // ignore malformed event
      }
    }

    eventNames.forEach((name) => source.addEventListener(name, handleEvent))

    return () => {
      active = false
      source.close()
    }
  }, [])

  return { events, connected }
}
