import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import SelectField from "../components/SelectField";
import {
  ListaCursos,
  ListaMateriasPorCurso,
  type materias,
  ListaEstudiantesPorCurso,
} from "../Controllers/CursoController";
import {
  ListaTareasPorMateria,
  ListaDetalleTarea,
  ListaDetallesPendientes,
  ConfirmarEnvioTarea,
  EliminarTarea,
  EditarDetalleTarea,
  CalificarDetalleTarea,
} from "../Controllers/TareaController";
import { EnviarTareaN8n } from "../Controllers/EnviarTareaController";
import type estudiantes from "../interfaces/estudiantes";
import type curso from "../interfaces/curso";
import type {
  tareaGuardada,
  detalleTareaGuardado,
} from "../interfaces/tareaGuardada";
import { ESTADO, estadoLabel } from "../constants/estados";
import { MensajeAvisos } from "../components/Alertas";
import { useAuth } from "../hooks/useAuth";

const ID_PERIODO = "26-27";
const NOTA_MAXIMA = 100;

// Fecha de hoy YYYY-MM-DD con la hora local
const obtenerHoy = () => {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
};

const formatearFecha = (fecha: string) => {
  const [anio, mes, dia] = fecha.split("-");
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : fecha;
};

const avisoRapido = (title: string) =>
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title,
    showConfirmButton: false,
    timer: 1800,
  });

function EstadoBadge({ estado }: { estado: number }) {
  const estilos =
    estado === ESTADO.COMPLETADA
      ? "bg-blue-100 text-blue-700"
      : estado === ESTADO.ASIGNADA
        ? "bg-green-100 text-green-700"
        : "bg-amber-100 text-amber-700";
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${estilos}`}>
      {estadoLabel[estado] ?? "Desconocido"}
    </span>
  );
}

function EnvioBadge({ enviada }: { enviada: boolean }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
        enviada ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
      }`}
    >
      {enviada ? "Enviada" : "Pendiente"}
    </span>
  );
}

const btnBase =
  "rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";
const btnNeutro = `${btnBase} border border-slate-300 text-slate-700 hover:bg-slate-100`;
const btnPrimario = `${btnBase} bg-blue-600 text-white hover:bg-blue-700`;
const btnPeligro = `${btnBase} border border-red-300 text-red-600 hover:bg-red-50`;

type AccionDetalle = { tipo: "editar" | "calificar"; id: number } | null;

function EnviarTarea() {
  const { docente } = useAuth();

  const [listaCursos, setListaCursos] = useState<curso[]>([]);
  const [listaMaterias, setListaMaterias] = useState<materias[]>([]);
  const [listaEstudiantes, setListaEstudiantes] = useState<estudiantes[]>([]);
  const [tareas, setTareas] = useState<tareaGuardada[]>([]);
  const [detalles, setDetalles] = useState<detalleTareaGuardado[]>([]);

  const [cursoId, setCursoId] = useState("");
  const [materiaId, setMateriaId] = useState("");
  const [tareaDetalleId, setTareaDetalleId] = useState<number | null>(null);

  const [cargandoTareas, setCargandoTareas] = useState(false);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [enviandoId, setEnviandoId] = useState<number | null>(null);

  // Edición / calificación de una fila del detalle
  const [accion, setAccion] = useState<AccionDetalle>(null);
  const [draft, setDraft] = useState("");
  const [guardando, setGuardando] = useState(false);

  // ---------- Carga inicial de cursos ----------
  useEffect(() => {
    if (!docente?.id_docente) return;

    ListaCursos(docente.id_docente, ID_PERIODO)
      .then((data) => setListaCursos(data ?? []))
      .catch((error) => console.error("Error al cargar cursos:", error));
  }, [docente?.id_docente]);

  // ---------- Opciones de los selects ----------
  const opcionesCursos = listaCursos.map((c) => ({
    id: c.id_curso,
    nombre: c.curso,
  }));

  const opcionesMaterias = listaMaterias.map((m) => ({
    id: m.id_docente_curso_detalle,
    nombre: m.materia,
  }));

  // matrícula -> nombre completo
  const nombrePorMatricula = useMemo(
    () =>
      new Map(
        listaEstudiantes.map((e) => [
          e.matricula,
          `${e.nombres} ${e.apellidos}`,
        ]),
      ),
    [listaEstudiantes],
  );

  const tareaSeleccionada =
    tareas.find((t) => t.id_tarea === tareaDetalleId) ?? null;

  // Reglas de las acciones del detalle
  const esHoyFechaEntrega =
    tareaSeleccionada !== null && tareaSeleccionada.fecha_fin === obtenerHoy();
  const puedeCalificar =
    tareaSeleccionada?.id_estado === ESTADO.ASIGNADA && esHoyFechaEntrega;
  const puedeEditarAsignacion =
    tareaSeleccionada?.id_estado === ESTADO.GENERADA;

  const motivoNoCalificar =
    tareaSeleccionada?.id_estado !== ESTADO.ASIGNADA
      ? "Solo se puede calificar una tarea asignada"
      : !esHoyFechaEntrega
        ? "Solo se puede calificar el día de la fecha de entrega"
        : undefined;

  const cerrarDetalle = () => {
    setTareaDetalleId(null);
    setDetalles([]);
    setAccion(null);
  };

  // ---------- Filtros ----------
  const handleCursoChange = async (value: string) => {
    setCursoId(value);
    setMateriaId("");
    setListaMaterias([]);
    setListaEstudiantes([]);
    setTareas([]);
    cerrarDetalle();

    if (!value || !docente?.id_docente) return;

    try {
      const [materiasData, estudiantesData] = await Promise.all([
        ListaMateriasPorCurso(docente.id_docente, Number(value), ID_PERIODO),
        ListaEstudiantesPorCurso(Number(value), ID_PERIODO),
      ]);
      setListaMaterias(materiasData ?? []);
      setListaEstudiantes(
        (estudiantesData ?? []).map((e) => ({ ...e, correo: "", perfil: "" })),
      );
    } catch (error) {
      console.error("Error al cargar materias/estudiantes:", error);
    }
  };

  const handleMateriaChange = async (value: string) => {
    setMateriaId(value);
    setTareas([]);
    cerrarDetalle();

    if (!value) return;

    try {
      setCargandoTareas(true);
      setTareas(await ListaTareasPorMateria(Number(value)));
    } catch (error) {
      console.error("Error al cargar tareas:", error);
      MensajeAvisos({
        title: "Error al cargar las tareas",
        texto: "No se pudieron cargar las tareas de esta materia.",
        icono: "error",
        confirmacion: "Ok",
      });
    } finally {
      setCargandoTareas(false);
    }
  };

  // ---------- Acciones de la tabla de tareas ----------
  const verDetalle = async (t: tareaGuardada) => {
    setTareaDetalleId(t.id_tarea);
    setDetalles([]);
    setAccion(null);

    try {
      setCargandoDetalle(true);
      setDetalles(await ListaDetalleTarea(t.id_tarea));
    } catch (error) {
      console.error("Error al cargar el detalle:", error);
      MensajeAvisos({
        title: "Error al cargar el detalle",
        texto: "No se pudo cargar el detalle de la tarea.",
        icono: "error",
        confirmacion: "Ok",
      });
    } finally {
      setCargandoDetalle(false);
    }
  };

  const eliminarTarea = async (t: tareaGuardada) => {
    if (t.id_estado !== ESTADO.GENERADA) return;

    const confirmacion = await Swal.fire({
      title: "¿Eliminar tarea?",
      text: "Se eliminará la tarea y el detalle de todos los estudiantes.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    });
    if (!confirmacion.isConfirmed) return;

    try {
      await EliminarTarea(t.id_tarea);
      setTareas((prev) => prev.filter((x) => x.id_tarea !== t.id_tarea));
      if (tareaDetalleId === t.id_tarea) cerrarDetalle();
      MensajeAvisos({
        title: "Tarea eliminada",
        texto: "La tarea se eliminó correctamente.",
        icono: "success",
        confirmacion: "Ok",
      });
    } catch (error) {
      console.error("Error al eliminar la tarea:", error);
      MensajeAvisos({
        title: "Error al eliminar la tarea",
        texto: "No se pudo eliminar la tarea. Intentar nuevamente",
        icono: "error",
        confirmacion: "Ok",
      });
    }
  };

  const enviarTarea = async (t: tareaGuardada) => {
    if (enviandoId !== null) return;
    if (t.id_estado !== ESTADO.GENERADA && t.id_estado !== ESTADO.ASIGNADA) {
      return;
    }

    try {
      setEnviandoId(t.id_tarea);

      // 1. Solo los detalles que todavía no se han enviado
      const pendientes = await ListaDetallesPendientes(t.id_tarea);
      if (pendientes.length === 0) {
        await Swal.fire({
          title: "Nada por enviar",
          text: "Todas las asignaciones de esta tarea ya fueron enviadas.",
          icon: "info",
        });
        return;
      }

      const confirmacion = await Swal.fire({
        title: "¿Enviar tarea?",
        text: `Se enviarán ${pendientes.length} asignación(es) a los estudiantes.`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Sí, enviar",
        cancelButtonText: "Cancelar",
      });
      if (!confirmacion.isConfirmed) return;

      // 2. n8n envía los correos y devuelve cuáles salieron
      const nombreMateria =
        listaMaterias.find((m) => String(m.id_docente_curso_detalle) === materiaId)
          ?.materia ?? "";

      const resultados = await EnviarTareaN8n({
        idTarea: t.id_tarea,
        descripcionTarea: t.descripcion,
        materia: nombreMateria,
        fechaEntrega: t.fecha_fin,
        detalles: pendientes.map((p) => ({
          ...p,
          estudiante: nombrePorMatricula.get(p.matricula) ?? p.matricula,
        })),
      });

      const enviados = resultados
        .filter((r) => r.enviada)
        .map((r) => r.id_detalle_tarea);
      const fallidos = pendientes.length - enviados.length;

      // 3. Se marcan como enviados solo los que n8n confirmó
      if (enviados.length > 0) {
        try {
          await ConfirmarEnvioTarea(t.id_tarea, enviados);
        } catch (error) {
          console.error("Error al registrar el envío:", error);
          await Swal.fire({
            title: "Correos enviados, pero no registrados",
            text: "Los correos salieron, pero no se pudo guardar el envío en la base de datos. No vuelvas a enviar esta tarea hasta corregirlo.",
            icon: "warning",
          });
          return;
        }
      }

      // 4. Se refresca la pantalla
      setTareas(await ListaTareasPorMateria(Number(materiaId)));
      if (tareaDetalleId === t.id_tarea) {
        setDetalles(await ListaDetalleTarea(t.id_tarea));
      }

      if (fallidos === 0) {
        await Swal.fire({
          title: "Tarea enviada",
          text: `Se enviaron ${enviados.length} asignación(es) correctamente.`,
          icon: "success",
        });
      } else {
        await Swal.fire({
          title: "Envío incompleto",
          text: `Se enviaron ${enviados.length} y quedaron ${fallidos} pendiente(s). Puedes volver a pulsar "Enviar pendientes".`,
          icon: "warning",
        });
      }
    } catch (error) {
      console.error("Error al enviar la tarea:", error);
      MensajeAvisos({
        title: "Error al enviar la tarea",
        texto: "No se pudo enviar la tarea. Intentar nuevamente",
        icono: "error",
        confirmacion: "Ok",
      });
    } finally {
      setEnviandoId(null);
    }
  };

  // ---------- Acciones del detalle ----------
  const empezarEditar = (d: detalleTareaGuardado) => {
    setAccion({ tipo: "editar", id: d.id_detalle_tarea });
    setDraft(d.descripcion);
  };

  const empezarCalificar = (d: detalleTareaGuardado) => {
    setAccion({ tipo: "calificar", id: d.id_detalle_tarea });
    setDraft(d.nota !== null ? String(d.nota) : "");
  };

  const cancelarAccion = () => {
    if (guardando) return;
    setAccion(null);
  };

  const notaDraft = Number(draft.replace(",", "."));
  const notaValida =
    draft.trim() !== "" &&
    !Number.isNaN(notaDraft) &&
    notaDraft >= 0 &&
    notaDraft <= NOTA_MAXIMA;

  const guardarAccion = async () => {
    if (!accion || guardando) return;

    try {
      setGuardando(true);

      if (accion.tipo === "editar") {
        const texto = draft.trim();
        if (texto === "") return;

        await EditarDetalleTarea(accion.id, texto);
        setDetalles((prev) =>
          prev.map((d) =>
            d.id_detalle_tarea === accion.id ? { ...d, descripcion: texto } : d,
          ),
        );
        avisoRapido("Asignación actualizada");
      } else {
        if (!notaValida) return;

        await CalificarDetalleTarea(accion.id, notaDraft);
        setDetalles((prev) =>
          prev.map((d) =>
            d.id_detalle_tarea === accion.id ? { ...d, nota: notaDraft } : d,
          ),
        );
        avisoRapido("Nota guardada");
      }

      setAccion(null);
    } catch (error) {
      console.error("Error al guardar:", error);
      MensajeAvisos({
        title: "No se pudo guardar",
        texto:
          accion.tipo === "editar"
            ? "No se pudo actualizar la asignación. Intentar nuevamente"
            : "No se pudo guardar la nota. Intentar nuevamente",
        icono: "error",
        confirmacion: "Ok",
      });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-slate-800">Enviar tarea</h1>

      {/* Filtros */}
      <div className="flex flex-wrap items-end gap-4">
        <SelectField
          id="curso"
          label="Curso"
          opciones={opcionesCursos}
          value={cursoId}
          onChange={handleCursoChange}
          placeholder="Selecciona un curso"
        />
        <SelectField
          id="materia"
          label="Materia"
          opciones={opcionesMaterias}
          value={materiaId}
          onChange={handleMateriaChange}
          placeholder="Selecciona una materia"
          disabled={cursoId === ""}
        />
      </div>

      {/* Tabla de tareas */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Tarea</th>
              <th className="px-4 py-3 font-medium">Fecha de entrega</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {materiaId === "" ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                  Selecciona un curso y una materia para ver las tareas
                </td>
              </tr>
            ) : cargandoTareas ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                  Cargando tareas...
                </td>
              </tr>
            ) : tareas.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                  Esta materia no tiene tareas
                </td>
              </tr>
            ) : (
              tareas.map((t) => {
                const puedeEliminar = t.id_estado === ESTADO.GENERADA;
                const puedeEnviar =
                  t.id_estado === ESTADO.GENERADA ||
                  t.id_estado === ESTADO.ASIGNADA;
                return (
                  <tr
                    key={t.id_tarea}
                    className={`border-t border-slate-100 ${
                      t.id_tarea === tareaDetalleId
                        ? "bg-blue-50"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="px-4 py-3 text-slate-800">
                      {t.descripcion}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatearFecha(t.fecha_fin)}
                    </td>
                    <td className="px-4 py-3">
                      <EstadoBadge estado={t.id_estado} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          className={btnNeutro}
                          onClick={() => verDetalle(t)}
                        >
                          Ver detalle
                        </button>
                        <button
                          className={btnPrimario}
                          onClick={() => enviarTarea(t)}
                          disabled={!puedeEnviar || enviandoId !== null}
                          title={
                            !puedeEnviar
                              ? "Una tarea completada no se puede enviar"
                              : undefined
                          }
                        >
                          {enviandoId === t.id_tarea
                            ? "Enviando..."
                            : t.id_estado === ESTADO.ASIGNADA
                              ? "Enviar pendientes"
                              : "Enviar"}
                        </button>
                        <button
                          className={btnPeligro}
                          onClick={() => eliminarTarea(t)}
                          disabled={!puedeEliminar}
                          title={
                            !puedeEliminar
                              ? "Solo se puede eliminar una tarea generada"
                              : undefined
                          }
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Tabla de detalle por estudiante */}
      {tareaSeleccionada && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              Detalle por estudiante
            </h2>
            <button className={btnNeutro} onClick={cerrarDetalle}>
              Cerrar detalle
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Matrícula</th>
                  <th className="px-4 py-3 font-medium">Estudiante</th>
                  <th className="px-4 py-3 font-medium">Tarea</th>
                  <th className="px-4 py-3 font-medium">Envío</th>
                  <th className="px-4 py-3 font-medium">Nota</th>
                  <th className="px-4 py-3 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cargandoDetalle ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                      Cargando detalle...
                    </td>
                  </tr>
                ) : detalles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                      Esta tarea no tiene detalle
                    </td>
                  </tr>
                ) : (
                  detalles.map((d) => {
                    const editando =
                      accion?.tipo === "editar" &&
                      accion.id === d.id_detalle_tarea;
                    const calificando =
                      accion?.tipo === "calificar" &&
                      accion.id === d.id_detalle_tarea;

                    return (
                      <tr
                        key={d.id_detalle_tarea}
                        className="border-t border-slate-100 align-top"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {d.matricula}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-800">
                          {nombrePorMatricula.get(d.matricula) ?? "—"}
                        </td>
                        <td className="w-1/2 px-4 py-3 text-slate-700">
                          {editando ? (
                            <textarea
                              rows={3}
                              value={draft}
                              onChange={(e) => setDraft(e.target.value)}
                              disabled={guardando}
                              className="w-full resize-none rounded-lg border border-slate-300 p-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 disabled:bg-slate-100"
                            />
                          ) : (
                            <span className="whitespace-pre-line">
                              {d.descripcion}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <EnvioBadge enviada={d.enviada} />
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {calificando ? (
                            <input
                              type="number"
                              min={0}
                              max={NOTA_MAXIMA}
                              step="0.01"
                              value={draft}
                              onChange={(e) => setDraft(e.target.value)}
                              disabled={guardando}
                              className="w-24 rounded-lg border border-slate-300 p-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 disabled:bg-slate-100"
                            />
                          ) : (
                            (d.nota ?? "—")
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {editando || calificando ? (
                            <div className="flex flex-wrap gap-2">
                              <button
                                className={btnPrimario}
                                onClick={guardarAccion}
                                disabled={
                                  guardando ||
                                  (editando
                                    ? draft.trim() === ""
                                    : !notaValida)
                                }
                              >
                                {guardando ? "Guardando..." : "Guardar"}
                              </button>
                              <button
                                className={btnNeutro}
                                onClick={cancelarAccion}
                                disabled={guardando}
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              <button
                                className={btnNeutro}
                                onClick={() => empezarCalificar(d)}
                                disabled={!puedeCalificar || accion !== null}
                                title={motivoNoCalificar}
                              >
                                Calificar
                              </button>
                              <button
                                className={btnNeutro}
                                onClick={() => empezarEditar(d)}
                                disabled={
                                  !puedeEditarAsignacion || accion !== null
                                }
                                title={
                                  !puedeEditarAsignacion
                                    ? "Solo se puede editar una tarea generada"
                                    : undefined
                                }
                              >
                                Editar asignación
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default EnviarTarea;