import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { currentSlot } from '../lib/slots'
import { toMin } from '../lib/sueno'
import { pedirPermisoPush, pushActivo } from '../lib/onesignal'

const supported = () => typeof window !== 'undefined' && 'Notification' in window

/**
 * Recordatorio en :00 y :30 mientras la app esté abierta (o instalada y en segundo plano).
 * Limitación honesta: sin un servidor de Web Push no se puede avisar con la app totalmente cerrada.
 * `needsReminder()` evita avisar si el bloque anterior ya está registrado.
 */
export function useTimeNotifier({ enabled, needsReminder, onOpen, onWake, perfil }) {
  const [permission, setPermission] = useState(supported() ? Notification.permission : 'unsupported')
  const last = useRef('')
  const needsRef = useRef(needsReminder)
  const openRef = useRef(onOpen)
  const wakeRef = useRef(onWake)
  const perfilRef = useRef(perfil)
  const firedRef = useRef('')
  needsRef.current = needsReminder
  openRef.current = onOpen
  wakeRef.current = onWake
  perfilRef.current = perfil

  const requestPermission = useCallback(async () => {
    if (!supported()) return toast('Tu navegador no soporta notificaciones')
    const result = await pedirPermisoPush()
    setPermission(result)
    if (result === 'granted') toast.success('Recordatorios activados')
  }, [])

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
  }, [])

  useEffect(() => {
    if (!enabled) return
    const notify = (title, body, tag, kind) => {
      if (pushActivo() || !supported() || Notification.permission !== 'granted') return // con push activo, avisa el servidor
      const opts = { body, tag, data: { kind } }
      navigator.serviceWorker?.ready
        .then((reg) => reg.showNotification(title, opts))
        .catch(() => new Notification(title, opts))
    }

    // Horario habitual de sueño: aviso al despertar y al acostarse.
    const sleepTick = (now) => {
      const p = perfilRef.current
      if (!p) return
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      const kind = hhmm === p.despertar ? 'despertar' : hhmm === p.dormir ? 'dormir' : null
      if (!kind) return
      const key = `${now.toDateString()}-${kind}-${hhmm}`
      if (firedRef.current === key) return
      firedRef.current = key
      if (kind === 'despertar') {
        toast('Buenos días', { description: '¿A qué hora te dormiste y cuándo despertaste?', action: { label: 'Anotar sueño', onClick: () => wakeRef.current?.() }, duration: 15000 })
        notify('Buenos días', '¿Cuánto dormiste? Anota tu sueño para abrir el día.', 'ct-despertar', 'despertar')
      } else {
        toast('Es hora de acostarte', { description: 'Descansar también es parte de tu balance.', duration: 10000 })
        notify('Es hora de acostarte', 'Descansar también es parte de tu balance.', 'ct-dormir', 'dormir')
      }
    }

    const tick = () => {
      const now = new Date()
      sleepTick(now)
      const m = now.getMinutes()
      if (m !== 0 && m !== 30) return
      const key = `${now.toDateString()}-${now.getHours()}:${m}`
      if (last.current === key) return
      // Solo mientras está despierto/a según su horario habitual (sin perfil: 06:30–22:00). Nunca a medianoche en punto.
      const mins = now.getHours() * 60 + m
      const p = perfilRef.current
      const w = p ? toMin(p.despertar) : 360, b = p ? toMin(p.dormir) : 1320
      const despierto = w < b ? mins > w && mins <= b : mins > w || mins <= b
      if (!despierto || mins === 0) return
      last.current = key
      const prev = currentSlot(new Date(now.getTime() - 60_000))
      if (prev && !needsRef.current(prev.id)) return

      toast('Hora de tu registro', {
        description: prev ? `¿Qué hiciste de ${prev.label}?` : 'Anota en qué invertiste los últimos 30 minutos.',
        action: { label: 'Registrar', onClick: () => openRef.current?.(prev?.id) },
        duration: 15000,
      })
      if (!pushActivo() && supported() && Notification.permission === 'granted') {
        const opts = { body: prev ? `¿Qué hiciste de ${prev.label}?` : '¿Qué hiciste en esta última media hora?', tag: 'ct-recordatorio' }
        navigator.serviceWorker?.ready
          .then((reg) => reg.showNotification('La Contabilidad de tu Tiempo', opts))
          .catch(() => new Notification('La Contabilidad de tu Tiempo', opts))
      }
    }
    const id = setInterval(tick, 15_000)
    return () => clearInterval(id)
  }, [enabled])

  return { permission, requestPermission }
}
