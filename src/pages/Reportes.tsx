import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { ROL } from "../context/auth";
import { useAuth } from "../hooks/useAuth";
import { ReporteDocente } from "../Controllers/ReporteController";
import type { FilaReporteDocente } from "../interfaces/reporteDocente";

const PERIODO_ACTUAL = "26-27";

interface CursoResumen {
  id_curso: number;
  curso: string;
  estudiantes: number;
  tareas: number;
  materias: string[];
}

function Tarjeta({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{titulo}</p>
      <p className="mt-1 text-3xl font-semibold text-blue-700">{valor}</p>
    </div>
  );
}

function Reportes() {
  const { docente, perfil } = useAuth();
  const idDocente = docente?.id_docente;

  const [filas, setFilas] = useState<FilaReporteDocente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!idDocente) return;
    let cancelado = false;

    setCargando(true);
    setError(false);

    ReporteDocente(idDocente, PERIODO_ACTUAL)
      .then((data) => {
        if (!cancelado) setFilas(data);
      })
      .catch((e) => {
        console.error("Error al cargar el reporte:", e);
        if (!cancelado) setError(true);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [idDocente]);

  const totalTareas = useMemo(
    () => filas.reduce((suma, f) => suma + f.total_tareas, 0),
    [filas],
  );

  const maxTareas = useMemo(
    () => Math.max(1, ...filas.map((f) => f.total_tareas)),
    [filas],
  );

  // Un resumen por curso (un curso puede tener varias materias)
  const cursos = useMemo(() => {
    const mapa = new Map<number, CursoResumen>();
    filas.forEach((f) => {
      const actual = mapa.get(f.id_curso) ?? {
        id_curso: f.id_curso,
        curso: f.curso,
        estudiantes: f.total_estudiantes,
        tareas: 0,
        materias: [],
      };
      actual.tareas += f.total_tareas;
      actual.materias.push(f.materia);
      mapa.set(f.id_curso, actual);
    });
    return Array.from(mapa.values());
  }, [filas]);

  // Solo docentes
  if (!perfil) return null;
  if (perfil.id_rol !== ROL.DOCENTE) {
    return <Navigate to="/MenuPrincipal" replace />;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-slate-800">Reportes</h1>

      {cargando ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
          Cargando reportes...
        </p>
      ) : error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-600">
          No se pudo cargar el reporte. Intenta recargar la página.
        </p>
      ) : filas.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
          No tienes cursos asignados en este período
        </p>
      ) : (
        <>
          {/* Resumen */}
          <section className="grid gap-4 sm:grid-cols-3">
            <Tarjeta titulo="Cursos" valor={cursos.length} />
            <Tarjeta titulo="Materias" valor={filas.length} />
            <Tarjeta titulo="Tareas creadas" valor={totalTareas} />
          </section>

          {/* Por materia */}
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-slate-800">
              Tareas por materia
            </h2>
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-medium">Materia</th>
                    <th className="px-4 py-3 font-medium">Curso</th>
                    <th className="px-4 py-3 font-medium">Tareas</th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((f) => (
                    <tr
                      key={f.id_docente_curso_detalle}
                      className="border-t border-slate-100"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                        {f.materia}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {f.curso}
                      </td>
                      <td className="w-1/2 px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-2 flex-1 rounded-full bg-slate-100">
                            <div
                              className="h-2 rounded-full bg-blue-600"
                              style={{
                                width: `${(f.total_tareas / maxTareas) * 100}%`,
                              }}
                            />
                          </div>
                          <span className="w-8 text-right font-semibold text-slate-800">
                            {f.total_tareas}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Cursos */}
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-slate-800">Mis cursos</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {cursos.map((c) => (
                <article
                  key={c.id_curso}
                  className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h3 className="text-base font-semibold text-blue-700">
                    {c.curso}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {c.estudiantes} estudiante{c.estudiantes === 1 ? "" : "s"} ·{" "}
                    {c.tareas} tarea{c.tareas === 1 ? "" : "s"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {c.materias.map((m) => (
                      <span
                        key={m}
                        className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-sky-700"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default Reportes;
