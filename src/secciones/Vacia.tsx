export function Vacia({ nombre }: { nombre: string }) {
  return (
    <main className="contenido contenido-seccion">
      <h1>{nombre}</h1>
      <p className="vacio">Esta sección todavía está vacía.</p>
    </main>
  )
}
