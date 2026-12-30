import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Enlace, navegar } from '../lib/router'
import { borrarActividad, cargarConstructor, guardarActividad, listarRetosGestion, publicarTodos } from './datos'
import { TIPOS_MEDIO, TIPOS_PASO, cambiaEstructura, limpiarActividad, moverPaso, pasoNuevo } from './reglas'
import { Cargando, Etiqueta, campo } from './ui'
import Jugador, { Mascota } from '../classroom/Jugador'
import { respuestasIniciales } from '../classroom/reglas'
import { COLORES, DIBUJOS, NOMBRES_DIBUJO, PALETA, temaDe } from '../classroom/tema'

const lineas = (v) => (v || []).join('\n')
const deLineas = (t) => t.split('\n')

function Paso({ paso, i, total, onCambio, onMover, onQuitar }) {
  const set = (k) => (e) => onCambio({ ...paso, [k]: e.target.value })
  const etiqueta = TIPOS_PASO.find(([t]) => t === paso.tipo)?.[1] ?? paso.tipo
  return (
    <li className="tarjeta-sm space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-zinc-700"><span className="tnum mr-2 inline-grid size-6 place-items-center rounded-full bg-zinc-200 text-xs">{i + 1}</span>{etiqueta}</p>
        <div className="flex gap-1">
          <button type="button" onClick={() => onMover(-1)} disabled={i === 0} aria-label={`Subir el paso ${i + 1}`} className="btn-press grid size-9 place-items-center rounded-full hover:bg-zinc-100 disabled:opacity-30"><ArrowUp className="size-4" /></button>
          <button type="button" onClick={() => onMover(1)} disabled={i === total - 1} aria-label={`Bajar el paso ${i + 1}`} className="btn-press grid size-9 place-items-center rounded-full hover:bg-zinc-100 disabled:opacity-30"><ArrowDown className="size-4" /></button>
          <button type="button" onClick={onQuitar} aria-label={`Quitar el paso ${i + 1}`} className="btn-press grid size-9 place-items-center rounded-full text-brand-deep hover:bg-brand-tint"><Trash2 className="size-4" /></button>
        </div>
      </div>
      {paso.tipo !== 'frase' && <input value={paso.titulo} onChange={set('titulo')} placeholder={paso.tipo === 'grupo' ? 'Título (opcional)' : 'Título del paso'} aria-label={`Título del paso ${i + 1}`} className={campo} />}
      {(paso.tipo === 'lista' || paso.tipo === 'agradecer') && (
        <Etiqueta texto="Cantidad de renglones"><input inputMode="numeric" value={paso.meta} onChange={set('meta')} className={`${campo} mt-1.5 sm:w-40`} /></Etiqueta>
      )}
      {paso.tipo === 'agradecer' && (
        <Etiqueta texto="Ejemplos" ayuda="Uno por línea. Aparecen como ayuda al escribir."><textarea rows={3} value={lineas(paso.ejemplos)} onChange={(e) => onCambio({ ...paso, ejemplos: deLineas(e.target.value) })} className={`${campo} mt-1.5`} /></Etiqueta>
      )}
      {paso.tipo === 'encuesta' && (
        <Etiqueta texto="Opciones" ayuda="Una por línea, mínimo dos."><textarea rows={4} value={lineas(paso.opciones)} onChange={(e) => onCambio({ ...paso, opciones: deLineas(e.target.value) })} className={`${campo} mt-1.5`} /></Etiqueta>
      )}
      {paso.tipo === 'lectura' && <Etiqueta texto="Texto para leer"><textarea rows={5} value={paso.texto} onChange={set('texto')} className={`${campo} mt-1.5`} /></Etiqueta>}
      {paso.tipo === 'frase' && <Etiqueta texto="Frase"><textarea rows={2} value={paso.frase} onChange={set('frase')} className={`${campo} mt-1.5`} placeholder="Gracias, gracias, gracias" /></Etiqueta>}
      {paso.tipo === 'grupo' && <Etiqueta texto="Pregunta para el grupo"><textarea rows={2} value={paso.pregunta} onChange={set('pregunta')} className={`${campo} mt-1.5`} /></Etiqueta>}
    </li>
  )
}

/** El día como lo ve un participante, con respuestas de mentira que no se guardan en ninguna parte. */
function VistaPrevia({ actividad, reto, onCerrar }) {
  const [resp, setResp] = useState(() => respuestasIniciales(actividad.pasos))
  return <Jugador actividad={actividad} reto={reto} resp={resp} onCambio={(i) => (v) => setResp((r) => ({ ...r, [i]: v }))} guardado="" terminada={false} previa onTerminar={onCerrar} onSalir={onCerrar} />
}

function Editor({ reto, etapas, dia, existente, onGuardado, onBorrado }) {
  const inicial = useMemo(() => existente
    ? { dia, titulo: existente.titulo, consigna: existente.consigna, estado: existente.estado, medios: structuredClone(existente.medios || []), pasos: structuredClone(existente.pasos || []), tema: { ...(existente.tema || {}) } }
    : { dia, titulo: '', consigna: '', estado: 'borrador', medios: [], pasos: [], tema: {} }, [dia, existente])
  const [f, setF] = useState(inicial)
  const [guardando, setGuardando] = useState(false)
  const [avisoEstructura, setAvisoEstructura] = useState(false)
  const [confirmarBorrar, setConfirmarBorrar] = useState(false)
  const [nuevoTipo, setNuevoTipo] = useState('hacer')
  const [vista, setVista] = useState(null)
  useEffect(() => { setF(inicial); setAvisoEstructura(false); setConfirmarBorrar(false) }, [inicial])

  const cambiado = JSON.stringify(f) !== JSON.stringify(inicial)
  const setPaso = (i, p) => setF((x) => ({ ...x, pasos: x.pasos.map((q, k) => (k === i ? p : q)) }))
  const setTema = (k, v) => setF((x) => ({ ...x, tema: { ...x.tema, [k]: v } }))
  const muestra = useMemo(() => temaDe({ dia, tema: f.tema }), [dia, f.tema])
  const setMedio = (i, k, v) => setF((x) => ({ ...x, medios: x.medios.map((m, j) => (j === i ? { ...m, [k]: v } : m)) }))

  async function guardar(forzar = false) {
    const { fila, error } = limpiarActividad(f, reto.duracion_dias)
    if (error) return toast.error(error)
    if (!forzar && existente?.tieneEntregas && cambiaEstructura(existente.pasos || [], fila.pasos)) { setAvisoEstructura(true); return }
    setGuardando(true)
    try { await guardarActividad(reto, etapas, fila); toast.success(fila.estado === 'publicada' ? `Día ${fila.dia} guardado y publicado.` : `Día ${fila.dia} guardado como borrador.`); setAvisoEstructura(false); await onGuardado() }
    catch (e) { toast.error(e.message) } finally { setGuardando(false) }
  }
  // Vista previa: el día tal como lo ve un participante, con lo que hay escrito ahora (aunque no esté guardado). No guarda nada.
  function previsualizar() {
    const { fila, error } = limpiarActividad({ ...f, estado: 'borrador' }, reto.duracion_dias)
    if (error) return toast.error(error)
    setVista({ ...fila, id: `vista-${dia}` })
  }
  async function borrar() {
    if (!confirmarBorrar) { setConfirmarBorrar(true); return }
    try { await borrarActividad(existente.id); toast.success(`Día ${dia} eliminado.`); await onBorrado() } catch (e) { toast.error(e.message) }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); guardar() }} className="tarjeta space-y-6 p-5 sm:p-8" aria-label={`Editar el día ${dia}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-medium">Día {dia}</h2>
        {existente?.tieneEntregas && <span className="rounded-full bg-[#F3E5C2] px-3 py-1 text-[13px] text-zinc-800">Ya tiene respuestas de participantes</span>}
      </div>
      <Etiqueta texto="Título"><input required value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} className={`${campo} mt-1.5`} placeholder="Agradecer lo que llamamos negatividad" /></Etiqueta>
      <Etiqueta texto="Mensaje del día" ayuda="La indicación que lee la persona antes de empezar."><textarea rows={4} value={f.consigna} onChange={(e) => setF({ ...f, consigna: e.target.value })} className={`${campo} mt-1.5`} /></Etiqueta>

      <section aria-label="Aspecto del día" className="space-y-4">
        <div>
          <h3 className="text-lg font-medium">Aspecto del día</h3>
          <p className="mt-1 text-[14px] text-zinc-500">El color y el dibujo con los que la persona ve este día a pantalla completa. Si lo dejas vacío, se usa uno según el número del día.</p>
        </div>
        <div className="grid items-start gap-4 sm:grid-cols-[1fr_1fr_8rem]">
          <div className="space-y-4">
            <Etiqueta texto="Color"><select value={f.tema?.color || ''} onChange={(e) => setTema('color', e.target.value)} className={`${campo} mt-1.5`}><option value="">Automático</option>{COLORES.map((c) => <option key={c} value={c}>{PALETA[c].nombre}</option>)}</select></Etiqueta>
            <Etiqueta texto="Etiqueta" ayuda="Una frase corta sobre el título, como «Al despertar»."><input maxLength={40} value={f.tema?.momento || ''} onChange={(e) => setTema('momento', e.target.value)} className={`${campo} mt-1.5`} placeholder="Al despertar" /></Etiqueta>
          </div>
          <Etiqueta texto="Dibujo"><select value={f.tema?.dibujo || ''} onChange={(e) => setTema('dibujo', e.target.value)} className={`${campo} mt-1.5`}><option value="">Automático</option>{NOMBRES_DIBUJO.map((d) => <option key={d} value={d}>{DIBUJOS[d]}</option>)}</select></Etiqueta>
          <div className="hidden sm:block" aria-hidden><div className="rounded-3xl p-2" style={{ background: PALETA[muestra.color].bg }}><Mascota tema={muestra} /></div></div>
        </div>
        <button type="button" onClick={previsualizar} className="btn-suave"><Eye className="size-4" aria-hidden />Vista previa del día</button>
      </section>

      <section aria-label="Medios">
        <div className="flex items-center justify-between"><h3 className="text-lg font-medium">Imágenes, audios y archivos</h3>
          <button type="button" onClick={() => setF((x) => ({ ...x, medios: [...x.medios, { tipo: 'imagen', titulo: '', url: '' }] }))} className="btn-suave btn-chico"><Plus className="size-4" aria-hidden />Agregar</button></div>
        {f.medios.length === 0 && <p className="mt-2 text-[14px] text-zinc-500">Sin medios. Pega la dirección de una imagen, un audio o un PDF.</p>}
        <ul className="mt-3 space-y-3">
          {f.medios.map((m, i) => (
            <li key={i} className="grid gap-2 sm:grid-cols-[9rem_1fr_1.6fr_auto]">
              <select value={m.tipo} onChange={(e) => setMedio(i, 'tipo', e.target.value)} aria-label={`Tipo del medio ${i + 1}`} className={campo}>{TIPOS_MEDIO.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              <input value={m.titulo} onChange={(e) => setMedio(i, 'titulo', e.target.value)} placeholder="Nombre" aria-label={`Nombre del medio ${i + 1}`} className={campo} />
              <input value={m.url} onChange={(e) => setMedio(i, 'url', e.target.value)} placeholder="https://… o /retos/…" aria-label={`Dirección del medio ${i + 1}`} className={campo} />
              <button type="button" onClick={() => setF((x) => ({ ...x, medios: x.medios.filter((_, j) => j !== i) }))} aria-label={`Quitar el medio ${i + 1}`} className="btn-press grid size-12 place-items-center rounded-full text-brand-deep hover:bg-brand-tint"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Pasos">
        <h3 className="text-lg font-medium">Pasos de la actividad</h3>
        <p className="mt-1 text-[14px] text-zinc-500">Lo que la persona hace ese día, en orden. El día queda completo cuando termina todos menos los opcionales.</p>
        <ol className="mt-3 space-y-3">
          {f.pasos.map((p, i) => <Paso key={i} paso={p} i={i} total={f.pasos.length} onCambio={(n) => setPaso(i, n)} onMover={(d) => setF((x) => ({ ...x, pasos: moverPaso(x.pasos, i, d) }))} onQuitar={() => setF((x) => ({ ...x, pasos: x.pasos.filter((_, k) => k !== i) }))} />)}
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          <select value={nuevoTipo} onChange={(e) => setNuevoTipo(e.target.value)} aria-label="Tipo de paso nuevo" className={`${campo} sm:max-w-sm`}>{TIPOS_PASO.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
          <button type="button" onClick={() => setF((x) => ({ ...x, pasos: [...x.pasos, pasoNuevo(nuevoTipo)] }))} className="btn-suave"><Plus className="size-4" aria-hidden />Agregar paso</button>
        </div>
      </section>

      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]">
        <input type="checkbox" checked={f.estado === 'publicada'} onChange={(e) => setF({ ...f, estado: e.target.checked ? 'publicada' : 'borrador' })} className="size-5 accent-brand-deep" />
        Publicado <span className="text-[14px] text-zinc-500">(los participantes lo ven cuando les toca ese día)</span>
      </label>

      {vista && <VistaPrevia actividad={vista} reto={reto} onCerrar={() => setVista(null)} />}

      {avisoEstructura && (
        <p role="alert" className="rounded-2xl bg-[#F3E5C2] p-4 text-[15px] text-zinc-800">Cambiaste el orden, el tipo o el título de algún paso, y este día ya tiene respuestas. Las respuestas se guardan por posición, así que podrían quedar en el paso equivocado. ¿Guardar de todos modos?
          <span className="mt-3 flex gap-2"><button type="button" onClick={() => guardar(true)} className="btn-primario btn-chico">Guardar de todos modos</button><button type="button" onClick={() => setAvisoEstructura(false)} className="btn-suave btn-chico">Revisar</button></span></p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={guardando || !cambiado} className="btn-primario px-8 disabled:opacity-60">{guardando && <Loader2 className="size-4 animate-spin" aria-hidden />}Guardar</button>
        {existente && <button type="button" onClick={borrar} className={confirmarBorrar ? 'btn-primario' : 'btn-suave'}>{confirmarBorrar ? 'Toca otra vez para eliminar' : 'Eliminar día'}</button>}
        {existente?.tieneEntregas && confirmarBorrar && <span className="text-[14px] text-brand-deep">Se borrarán también las respuestas de este día.</span>}
      </div>
    </form>
  )
}

/** Constructor del reto: calendario de días y editor de cada actividad (mensaje, medios y pasos). */
export default function Constructor({ slug }) {
  const [retos, setRetos] = useState(null)
  const [data, setData] = useState(null)
  const [dia, setDia] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { listarRetosGestion().then(setRetos).catch((e) => setError(e.message)) }, [])
  const elegido = slug || retos?.[0]?.slug
  const cargar = useCallback(async () => {
    if (!elegido) return
    try { setData(await cargarConstructor(elegido)); setError('') } catch (e) { setError(e.message) }
  }, [elegido])
  useEffect(() => { setData(null); setDia(null); cargar() }, [cargar])

  if (!retos) return <Cargando error={error} />
  if (retos.length === 0) return <p className="tarjeta-sm p-6 text-[16px] text-zinc-600">Aún no hay retos para armar.</p>
  if (!data) return <Cargando error={error} />
  const { reto, etapas, actividades } = data
  const porDia = new Map(actividades.map((a) => [a.dia, a]))
  const borradores = actividades.filter((a) => a.estado === 'borrador').length
  const sinActividad = reto.duracion_dias - actividades.length

  async function todos() {
    try { await publicarTodos(reto.id); toast.success('Todos los borradores quedaron publicados.'); await cargar() } catch (e) { toast.error(e.message) }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium sm:text-5xl">Constructor</h1>
          <p className="mt-2 text-[17px] text-zinc-600">{reto.titulo} · {reto.duracion_dias} días</p>
        </div>
        {retos.length > 1 && (
          <select value={reto.slug} onChange={(e) => navegar(`/gestion/constructor/${e.target.value}`)} aria-label="Reto" className={`${campo} sm:max-w-xs`}>{retos.map((r) => <option key={r.id} value={r.slug}>{r.titulo}</option>)}</select>
        )}
      </div>

      <p className="tnum mt-4 text-[15px] text-zinc-600">{actividades.length - borradores} publicados · {borradores} en borrador · {sinActividad} sin actividad</p>
      <ul className="mt-4 grid grid-cols-7 gap-2 sm:grid-cols-10 lg:grid-cols-14" aria-label="Días del reto">
        {Array.from({ length: reto.duracion_dias }, (_, k) => k + 1).map((n) => {
          const a = porDia.get(n)
          const estado = !a ? 'vacío' : a.estado === 'publicada' ? 'publicado' : 'borrador'
          const clases = n === dia ? 'bg-zinc-900 text-white ring-zinc-900' : !a ? 'bg-white text-zinc-500 ring-zinc-300 hover:bg-zinc-100' : a.estado === 'publicada' ? 'bg-[#DCEBEC] text-zinc-900 ring-transparent hover:bg-[#cfe2e3]' : 'bg-[#F3E5C2] text-zinc-900 ring-transparent hover:bg-[#ecdaad]'
          return (
            <li key={n}><button type="button" onClick={() => setDia(n)} aria-pressed={n === dia} aria-label={`Día ${n}, ${estado}${a ? `: ${a.titulo}` : ''}`}
              className={`btn-press tnum grid h-12 w-full place-items-center rounded-2xl text-[15px] font-medium ring-1 ${clases}`}>{n}</button></li>
          )
        })}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-zinc-600">
        <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-[#DCEBEC]" />Publicado</span>
        <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-[#F3E5C2]" />Borrador</span>
        <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-white ring-1 ring-zinc-300" />Sin actividad</span>
        {borradores > 0 && <button type="button" onClick={todos} className="btn-suave btn-chico ml-auto">Publicar los {borradores} borradores</button>}
      </div>

      <div className="mt-8">
        {dia
          ? <Editor key={dia} reto={reto} etapas={etapas} dia={dia} existente={porDia.get(dia)} onGuardado={cargar} onBorrado={async () => { await cargar() }} />
          : <p className="tarjeta-sm p-6 text-[16px] text-zinc-600">Elige un día del calendario para ver o editar su actividad.</p>}
      </div>
      <p className="mt-6 text-[14px] text-zinc-500">Con «Vista previa del día» ves lo que escribiste, sin guardarlo. Para ver el reto completo como participante, <Enlace href={`/retos/${reto.slug}`} className="underline underline-offset-4">abre el reto</Enlace> con una cuenta inscrita.</p>
    </div>
  )
}
