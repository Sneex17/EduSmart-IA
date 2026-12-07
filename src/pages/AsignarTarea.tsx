import { useEffect, useState } from "react";
import SelectField from "../components/SelectField";
import DateField from "../components/DateField";
import {
  ListaCursos,
  ListaMateriasPorCurso,
  type materias,
  ListaEstudiantesPorCurso,
} from "../Controllers/CursoController";
import { GenerarTarea } from "../Controllers/GenerarTareaController";
import type estudiantes from "../interfaces/estudiantes";
import type curso from "../interfaces/curso";
import type { ResultadoTarea } from "../interfaces/tareaPersonalizada";
import { MensajeAvisos } from "../components/Alertas";
import { useAuth } from "../hooks/useAuth";
import { GuardarTarea } from "../Controllers/GuardarTareaController";

const ID_PERIODO = "26-27";

const obtenerHoy = () => {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
};

const quitarAcentos = (texto: string) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const armarCorreo = (e: { nombres: string; apellidos: string }) =>
  `${quitarAcentos(e.nombres)}.${quitarAcentos(e.apellidos)}`
    .toLowerCase()
    .replace(/\s+/g, "") + "@edusmart.edu.do";

function AsignarTarea() {
  const { docente } = useAuth();
  const [listaCursos, setListaCursos] = useState<curso[]>([]);
  const [listaMaterias, setListaMaterias] = useState<materias[]>([]);
  const [listaEstudiantes, setListaEstudiantes] = useState<estudiantes[]>([]);
  const [resultado, setResultado] = useState<ResultadoTarea | null>(null);

  const [descripcion, setDescripcion] = useState("");
  const [cursoId, setCursoId] = useState("");
  const [materiaId, setMateriaId] = useState("");
  const [fechaEntrega, setFechaEntrega] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (!docente?.id_docente) return;

    ListaCursos(docente.id_docente, ID_PERIODO)
      .then((data) => setListaCursos(data ?? []))
      .catch((error) => console.error("Error al cargar cursos:", error));
  }, [docente?.id_docente]);

  const opcionesCursos = listaCursos.map((c) => ({
    id: c.id_curso,
    nombre: c.curso,
  }));

  const opcionesMaterias = listaMaterias.map((m) => ({
    id: m.id_docente_curso_detalle,
    nombre: m.materia,
  }));

  const handleCursoChange = async (value: string) => {
    setCursoId(value);
    setMateriaId("");
    setListaMaterias([]);
    setListaEstudiantes([]);
    setResultado(null);

    if (!value || !docente?.id_docente) return;

    try {
      const [materiasData, estudiantesData] = await Promise.all([
        ListaMateriasPorCurso(docente.id_docente, Number(value), ID_PERIODO),
        ListaEstudiantesPorCurso(Number(value), ID_PERIODO),
      ]);

      setListaMaterias(materiasData ?? []);
      setListaEstudiantes(
        (estudiantesData ?? []).map((e) => ({
          ...e,
          correo: armarCorreo(e),
          perfil: "leer, dormir y jugar", // reemplazar por el dato real cuando exista
        })),
      );
    } catch (error) {
      console.error("Error al cargar materias/estudiantes:", error);
    }
  };

  const puedeAsignar =
    descripcion.trim() !== "" &&
    cursoId !== "" &&
    materiaId !== "" &&
    fechaEntrega !== "" &&
    listaEstudiantes.length > 0;

  const handleAsignar = async () => {
  const nombreCurso =
    listaCursos.find((c) => String(c.id_curso) === cursoId)?.curso ?? "";
  const nombreMateria =
    listaMaterias.find(
      (m) => String(m.id_docente_curso_detalle) === materiaId,
    )?.materia ?? "";

  try {
    setCargando(true);

    // 1. Generar con IA
    const res = await GenerarTarea(
      {
        descripcion,
        curso: nombreCurso,
        idCurso: Number(cursoId),
        materia: nombreMateria,
        idMateria: Number(materiaId), // id_docente_curso_detalle
        fecha: fechaEntrega,
      },
      listaEstudiantes,
    );

    // Gemini puede omitir a algún estudiante: no se guarda a medias
    const incompletas = res.listaTareaPorEstudiante.filter(
      (t) => !t.descripcion?.trim(),
    );
    if (incompletas.length > 0) {
      throw new Error(
        `La IA no generó la tarea de ${incompletas.length} estudiante(s)`,
      );
    }

    // 2. Guardar tarea + detalle con estado "generada"
    await GuardarTarea({
      descripcion: res.descripcion_tarea,
      fechaInicio: obtenerHoy(),
      fechaFin: res.fecha,
      idDocenteCursoDetalle: Number(materiaId),
      estado: "generada",
      detalle: res.listaTareaPorEstudiante.map((t) => ({
        matricula: t.matricula,
        descripcion: t.descripcion.trim(),
      })),
    });

    setResultado(res);

    // 3. Alerta de éxito
    MensajeAvisos({
      title: "Tarea generada",
      texto: "Las tareas personalizadas se generaron y se guardaron correctamente.",
      icono: "success",
      confirmacion: "Ok",
    });
  } catch (error) {
    console.error(error);
    MensajeAvisos({
      title: "Error al generar la tarea",
      texto:
        "No se pudo generar o guardar las tareas personalizadas. Intentar nuevamente",
      icono: "error",
      confirmacion: "Ok",
    });
  } finally {
    setCargando(false);
  }
};

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-slate-800">Asignar tarea</h1>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="descripcion"
          className="text-sm font-medium text-slate-700"
        >
          Descripción de la tarea
        </label>
        <textarea
          id="descripcion"
          rows={4}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          placeholder="Describe la tarea que quieres generar..."
          className="resize-none rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30"
        />
      </div>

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
          onChange={setMateriaId}
          placeholder="Selecciona una materia"
          disabled={cursoId === ""}
        />

        <DateField
          id="fechaEntrega"
          label="Fecha de entrega"
          value={fechaEntrega}
          onChange={setFechaEntrega}
          min={obtenerHoy()}
        />

        <button
          onClick={handleAsignar}
          disabled={!puedeAsignar || cargando}
          className="h-11 cursor-pointer rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cargando ? "Generando..." : "Asignar tarea"}
        </button>
      </div>

      {/* Tabla de estudiantes */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Matrícula</th>
              <th className="px-4 py-3 font-medium">Estudiante</th>
              <th className="px-4 py-3 font-medium">Correo</th>
              <th className="px-4 py-3 font-medium">Perfil Estudiante</th>
            </tr>
          </thead>
          <tbody>
            {cursoId === "" ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                  Selecciona un curso para ver los estudiantes
                </td>
              </tr>
            ) : listaEstudiantes.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                  Este curso no tiene estudiantes
                </td>
              </tr>
            ) : (
              listaEstudiantes.map((est, i) => (
                <tr
                  key={est.matricula}
                  className="border-t border-slate-100 hover:bg-slate-50"
                >
                  <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                  <td className="px-4 py-3 text-slate-800">{est.matricula}</td>
                  <td className="px-4 py-3 text-slate-800">
                    {est.nombres} {est.apellidos}
                  </td>
                  <td className="px-4 py-3 text-slate-800">{est.correo}</td>
                  <td className="px-4 py-3 text-slate-800">{est.perfil}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Resultado generado por la IA */}
      {resultado && (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-slate-800">
            Tareas generadas
          </h2>
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Matrícula</th>
                  <th className="px-4 py-3 font-medium">Estudiante</th>
                  <th className="px-4 py-3 font-medium">Descripción</th>
                </tr>
              </thead>
              <tbody>
                {resultado.listaTareaPorEstudiante.map((t) => (
                  <tr key={t.matricula} className="border-t border-slate-100 align-top">
                    <td className="px-4 py-3 text-slate-800">{t.matricula}</td>
                    <td className="px-4 py-3 text-slate-800">{t.estudiante}</td>
                    <td className="whitespace-pre-line px-4 py-3 text-slate-800">
                      {t.descripcion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default AsignarTarea;