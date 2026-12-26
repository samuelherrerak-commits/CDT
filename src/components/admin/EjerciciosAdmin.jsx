import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Pencil, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../../lib/api'
import { PANTALLAS } from '../../ejercicios'
import Sheet from '../Sheet'

const campo = 'w-full rounded-xl bg-zinc-200/70 px-4 py-3 text-[16px] outline-none ring-1 ring-transparent transition-shadow placeholder:text-zinc-400 focus:bg-zinc-50 focus:ring-brand'
const VACIO = { id: '', titulo: '', descripcion: '', estado: 'borrador', orden: 99, url: '', avisar: true }

function tipo(e) {
  if (e.url) return 'Enlace externo'
  return PANTALLAS[e.id] ? 'Integrado en la app' : 'Sin pantalla todavía'
}

/** Qué ejercicios están publicados en el centro, en qué orden, y alta de nuevos. */
export default function EjerciciosAdmin() {
  const [lista, setLista] = useState(null)
  const [pushOk, setPushOk] = useState(true)
  const [edit, setEdit] = useState(null) // { ...ejercicio, nuevo }
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    try { const r = await api('admin_ejercicios'); setLista(r.ejercicios); setPushOk(r.pushConfigurado) } catch (e) { toast.error(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function guardar(datos) {
    setGuardando(true)
    try {
      const r = await api('admin_ejercicio', datos)
      if (r.push) toast[r.push.enviado ? 'success' : 'warning'](r.push.enviado ? 'Publicado y alumnos avisados' : `Publicado, pero sin notificación: ${r.push.motivo}`, { duration: r.push.enviado ? 4000 : 9000 })
      else toast.success('Guardado')
      setEdit(null); cargar()
    } catch (e) { toast.error(e.message) } finally { setGuardando(false) }
  }

  const alternar = (e) => guardar({ ...e, estado: e.estado === 'publicado' ? 'borrador' : 'publicado', avisar: false })

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-lg text-[15px] leading-relaxed text-zinc-600 text-pretty">Lo que está <b className="font-medium text-zinc-900">publicado</b> aparece en el inicio de todas las personas. Un borrador solo lo ves tú aquí.</p>
        <button onClick={() => setEdit({ ...VACIO, nuevo: true, orden: (lista?.length ?? 0) + 1 })} className="btn-press flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium ring-1 ring-zinc-900/15 hover:bg-zinc-200"><Plus className="size-4" aria-hidden />Nuevo ejercicio</button>
      </div>

      {!lista && <p className="mt-6 text-sm text-zinc-500">Cargando…</p>}
      <ul className="mt-6 divide-y divide-zinc-300 border-y border-zinc-300">
        {lista?.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
            <span className="tnum w-6 text-sm text-zinc-400">{e.orden}</span>
            <span className="min-w-0 flex-1 basis-56">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-medium" style={{ fontFamily: 'var(--font-display)' }}>{e.titulo}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${e.estado === 'publicado' ? 'bg-brand-tint text-brand-deep' : 'bg-zinc-200 text-zinc-600'}`}>{e.estado === 'publicado' ? 'Publicado' : 'Borrador'}</span>
              </span>
              <span className="block text-xs text-zinc-500">{tipo(e)} · <span className="font-mono">{e.id}</span></span>
            </span>
            <span className="flex gap-1">
              <button onClick={() => alternar(e)} disabled={guardando} className="btn-press rounded-xl px-3.5 py-2 text-sm text-zinc-700 ring-1 ring-zinc-900/15 hover:bg-zinc-200">{e.estado === 'publicado' ? 'Pasar a borrador' : 'Publicar'}</button>
              <button onClick={() => setEdit({ ...e, avisar: false })} aria-label={`Editar ${e.titulo}`} className="btn-press grid size-10 place-items-center rounded-xl text-zinc-600 hover:bg-zinc-200"><Pencil className="size-4" /></button>
            </span>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {edit && (
          <Sheet label="Ejercicio" onClose={() => setEdit(null)} onSubmit={(ev) => { ev.preventDefault(); guardar(edit) }}>
            <h2 className="text-2xl font-medium">{edit.nuevo ? 'Nuevo ejercicio' : 'Editar ejercicio'}</h2>
            <div className="max-h-[60dvh] space-y-3 overflow-y-auto p-0.5">
              <label className="block text-sm text-zinc-600">Identificador
                <input className={`${campo} mt-1.5 font-mono disabled:opacity-60`} value={edit.id} disabled={!edit.nuevo} onChange={(e) => setEdit({ ...edit, id: e.target.value.toLowerCase() })} pattern="[a-z0-9\-]{2,30}" required placeholder="metas-personales" />
                <span className="mt-1 block text-xs text-zinc-500">Letras minúsculas, números y guiones. Si es una pantalla de la app, debe coincidir con su nombre.</span>
              </label>
              <label className="block text-sm text-zinc-600">Título
                <input className={`${campo} mt-1.5`} value={edit.titulo} onChange={(e) => setEdit({ ...edit, titulo: e.target.value })} maxLength={80} required />
              </label>
              <label className="block text-sm text-zinc-600">Descripción
                <textarea className={`${campo} mt-1.5 min-h-20 resize-y`} value={edit.descripcion} onChange={(e) => setEdit({ ...edit, descripcion: e.target.value })} maxLength={300} />
              </label>
              <div className="grid grid-cols-[6rem_1fr] gap-3">
                <label className="block text-sm text-zinc-600">Orden
                  <input type="number" min="1" max="999" className={`${campo} tnum mt-1.5`} value={edit.orden} onChange={(e) => setEdit({ ...edit, orden: e.target.value })} />
                </label>
                <label className="block text-sm text-zinc-600">Enlace externo (opcional)
                  <input type="url" className={`${campo} mt-1.5`} value={edit.url} onChange={(e) => setEdit({ ...edit, url: e.target.value })} placeholder="https://" />
                </label>
              </div>
              <label className="block text-sm text-zinc-600">Estado
                <select className={`${campo} mt-1.5`} value={edit.estado} onChange={(e) => setEdit({ ...edit, estado: e.target.value })}>
                  <option value="borrador">Borrador (nadie lo ve)</option>
                  <option value="publicado">Publicado</option>
                </select>
              </label>
              {edit.estado === 'publicado' && (edit.nuevo || lista?.find((x) => x.id === edit.id)?.estado !== 'publicado') && (
                <label className="flex items-start gap-3 text-[15px]">
                  <input type="checkbox" checked={edit.avisar} onChange={(e) => setEdit({ ...edit, avisar: e.target.checked })} className="mt-1 size-4 accent-[var(--color-brand-deep)]" />
                  <span>Avisar a los alumnos por notificación{!pushOk && <span className="block text-xs text-brand-deep">OneSignal aún no está configurado: se publicará sin notificación.</span>}</span>
                </label>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setEdit(null)} className="btn-press h-12 rounded-xl px-4 text-zinc-600 hover:bg-zinc-200">Cancelar</button>
              <button disabled={guardando} className="btn-press h-12 flex-1 rounded-xl bg-brand-deep font-medium text-white disabled:opacity-60">Guardar</button>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  )
}
