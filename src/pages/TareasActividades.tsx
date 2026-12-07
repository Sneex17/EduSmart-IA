import { useEffect, useMemo, useState } from "react";
import SelectField from "../components/SelectField";
import { ListaTareasEstudiante } from "../Controllers/EstudiantetTareaController";
import type { TareaEstudiante } from "../interfaces/tareaEstudiante";
import { MensajeAvisos } from "../components/Alertas";
import { useAuth } from "../hooks/useAuth";

const PERIODO_ACTUAL = "26-27";

// "2026-10-30" -> "30/10/2026" (sin pasar por Date para evitar desfases de zona horaria)
const formatearFecha = (fecha: string) => {
  const [anio, mes, dia] = fecha.split("-");
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : fecha;
};

function TareasActividades() {
  const { estudiante } = useAuth();
  const matricula = estudiante?.matricula;

  const [tareas, setTareas] = useState<TareaEstudiante[]>([]);
  const [materiaId, setMateriaId] = useState("");
  const [cargando, setCargando] = useState(false);
  const [tareaDetalle, setTareaDetalle] = useState<TareaEstudiante | null>(
    null,
  );

  // ---------- Carga de todas las tareas del estudiante ----------
  useEffect(() => {
    if (!matricula) return;
    let cancelado = false;

    setCargando(true);
    ListaTareasEstudiante(matricula, PERIODO_ACTUAL)
      .then((data) => {
        if (!cancelado) setTareas(data);
      })
      .catch((error) => {
        console.error("Error al cargar las tareas:", error);
        if (!cancelado) {
          MensajeAvisos({
            title: "Error al cargar las tareas",
            texto: "No se pudieron cargar tus tareas. Intentar nuevamente",
            icono: "error",
            confirmacion: "Ok",
          });
        }
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [matricula]);

  // ---------- Cerrar el detalle con Escape ----------
  useEffect(() => {
    if (!tareaDetalle) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTareaDetalle(null);
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [tareaDetalle]);

  // ---------- Filtro por materia (opciones salen de las mismas tareas) ----------
  const opcionesMaterias = useMemo(() => {
    const unicas = new Map<number, string>();
    tareas.forEach((t) => unicas.set(t.id_materia, t.materia));
    return Array.from(unicas, ([id, nombre]) => ({ id, nombre }));
  }, [tareas]);

  const tareasFiltradas = useMemo(
    () =>
      materiaId === ""
        ? []
        : tareas.filter((t) => t.id_materia === Number(materiaId)),
    [tareas, materiaId],
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-slate-800">Mis tareas</h1>

      {/* Filtro de materia */}
      <div className="flex flex-wrap items-end gap-4">
        <SelectField
          id="materia"
          label="Materia"
          opciones={opcionesMaterias}
          value={materiaId}
          onChange={setMateriaId}
          placeholder="Selecciona una materia"
        />
      </div>

      {/* Tabla de tareas */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Materia</th>
              <th className="px-4 py-3 font-medium">Tarea</th>
              <th className="px-4 py-3 font-medium">Fecha de entrega</th>
              <th className="px-4 py-3 font-medium">Nota</th>
              <th className="px-4 py-3 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-slate-400"
                >
                  Cargando tus tareas...
                </td>
              </tr>
            ) : tareas.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-slate-400"
                >
                  Todavía no tienes tareas asignadas
                </td>
              </tr>
            ) : materiaId === "" ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-slate-400"
                >
                  Selecciona una materia para ver tus tareas
                </td>
              </tr>
            ) : (
              tareasFiltradas.map((t, i) => (
                <tr
                  key={t.id_detalle_tarea}
                  className="border-t border-slate-100 align-top hover:bg-slate-50"
                >
                  <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-800">
                    {t.materia}
                  </td>
                  <td className="w-1/2 px-4 py-3 text-slate-800">
                    <span className="line-clamp-2">
                      {t.descripcion_personal}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-800">
                    {formatearFecha(t.fecha_fin)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-800">
                    {t.nota ?? "Sin calificar"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setTareaDetalle(t)}
                      className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                    >
                      Ver detalle
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Detalle de la tarea */}
      {tareaDetalle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setTareaDetalle(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="detalle-titulo"
            className="flex max-h-[85vh] w-full max-w-xl flex-col gap-5 overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="detalle-titulo"
                className="text-xl font-semibold text-slate-800"
              >
                {tareaDetalle.materia}
              </h2>
              <button
                onClick={() => setTareaDetalle(null)}
                aria-label="Cerrar detalle"
                className="cursor-pointer rounded-md px-2 text-2xl leading-none text-slate-400 transition hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <dl className="flex gap-8 text-sm">
              <div>
                <dt className="text-slate-500">Fecha de entrega</dt>
                <dd className="font-medium text-slate-800">
                  {formatearFecha(tareaDetalle.fecha_fin)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Nota</dt>
                <dd className="font-medium text-slate-800">
                  {tareaDetalle.nota ?? "Sin calificar"}
                </dd>
              </div>
            </dl>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-medium text-slate-700">Tu tarea</h3>
              <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-800">
                {tareaDetalle.descripcion_personal}
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h3 className="text-sm font-medium text-slate-700">
                Descripción general del docente
              </h3>
              <p className="text-sm text-slate-800">
                {tareaDetalle.descripcion_general}
              </p>
            </section>

            <button
              onClick={() => setTareaDetalle(null)}
              className="h-11 cursor-pointer self-end rounded-lg border border-slate-300 px-6 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TareasActividades;
