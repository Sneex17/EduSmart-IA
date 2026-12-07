import axios from "axios";
import type estudiantes from "../interfaces/estudiantes";
import type { DatosTarea, ResultadoTarea } from "../interfaces/tareaPersonalizada";

const url = "/n8n/webhook/crear-tareas2";

export async function GenerarTarea(
  datos: DatosTarea,
  listaEstudiantes: estudiantes[],
): Promise<ResultadoTarea> {
  const body = {
    descripcion_tarea: datos.descripcion,
    curso: datos.curso,
    id_curso: datos.idCurso,
    materia: datos.materia,
    id_materia: datos.idMateria,
    fecha: datos.fecha,
    listaEstudiantes: listaEstudiantes.map((e) => ({
      matricula: e.matricula,
      estudiante: `${e.nombres} ${e.apellidos}`,
      correo: e.correo,
      perfil: e.perfil,
    })),
  };

  try {
    const { data } = await axios.post(url, body, {
      headers: { "Content-Type": "application/json" },
      timeout: 120000,
    });
    // n8n puede devolver un objeto o un arreglo de un elemento
    return Array.isArray(data) ? data[0] : data;
  } catch (error: any) {
    console.error(
      "Error al generar la tarea:",
      error.response?.data ?? error.message,
    );
    throw error;
  }
}