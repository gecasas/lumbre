import { useEffect, useState } from 'react'
import { Copias } from '../ajustes/Copias'
import { useAccion } from '../componentes/useAccion'
import type { Apertura, ClaseProblema, Copia } from '../datos/datos'
import type { Tienda } from '../estado/tienda'
import { Fuego } from '../fuego/Fuego'

const TEXTOS: Record<ClaseProblema, readonly [titulo: string, explicacion: string]> = {
  falta: ['No encuentro tus datos', 'La base de datos no está en su sitio, pero sí tus copias. No he creado otra vacía.'],
  danada: ['Tus datos están dañados', 'No he cambiado nada. Puedes recuperar una copia: el archivo dañado se aparta, no se borra.'],
  mas_nueva: ['Tus datos son de una versión más nueva', 'Lo mejor es abrirlos con esa versión de Lumbre. No he cambiado nada.'],
  en_uso: ['Lumbre ya está abierta', 'Solo una ventana puede usar tus datos a la vez. Cierra esta y sigue en la otra.'],
  sin_acceso: ['No puedo abrir tus datos', 'Puede ser cosa de permisos o del disco. No he cambiado nada.'],
  sin_actualizar: ['No he podido actualizar tus datos', 'No has perdido nada: siguen como estaban antes de instalar esta versión. Mira si queda sitio en el disco, cierra Lumbre y ábrela otra vez. Si vuelve a salir, avisa a quien te la pasó y no empieces de cero.'],
}

/** Ocupa el sitio de toda la app: mientras los datos no estén bien, no hay nada que se pueda tocar. */
export function Problema({ apertura, tienda }: { apertura: Extract<Apertura, { clase: 'problema' }>; tienda: Tienda }) {
  const [titulo, explicacion] = TEXTOS[apertura.problema]
  const [seguro, setSeguro] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()
  const [segunda, setSegunda] = useState<Copia[]>([])
  // Es justo para esto: el disco de siempre puede haber fallado.
  useEffect(() => void tienda.copias.listarSegunda().then(setSegunda).catch(() => undefined), [tienda])
  return (
    <main className="contenido contenido-estrecho">
      <Fuego nivel={3} modo="apagado" />
      <h1>{titulo}</h1>
      <p>{explicacion}</p>
      <p className="suave">{apertura.detalle}</p>
      {apertura.problema !== 'en_uso' && (
        <>
          <h2 className="subtitulo">Recuperar</h2>
          <Copias tienda={tienda} copias={apertura.copias} segunda={segunda} alAcabar={() => undefined} />
          <h2 className="subtitulo">Empezar de cero</h2>
          {seguro ? (
            <div className="franja" role="alertdialog" aria-label="Confirmar">
              <p><strong>¿Empezar sin ningún dato?</strong><span className="suave">Lo que hay ahora se aparta en la carpeta «apartadas», no se borra.</span></p>
              <span className="franja-botones">
                <button className="boton boton-peligro" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.empezarDeCero()))}>Empezar de cero</button>
                <button className="boton" autoFocus onClick={() => setSeguro(false)}>Cancelar</button>
              </span>
            </div>
          ) : (
            <button className="boton boton-suave" onClick={() => setSeguro(true)}>Empezar de cero…</button>
          )}
          {error && <p role="alert" className="error">{error}</p>}
        </>
      )}
    </main>
  )
}
