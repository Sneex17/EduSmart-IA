import axios from "axios";
import type {
  detallePendiente,
  resultadoEnvio,
} from "../interfaces/tareaGuardada";

const url = "/n8n/webhook-test/confirmar-tareas";

export interface DatosEnvio {
  idTarea: number;
  descripcionTarea: string;
  materia: string;
  fechaEntrega: string;
  detalles: (detallePendiente & { estudiante: string })[];
}

export async function EnviarTareaN8n(
  datos: DatosEnvio,
): Promise<resultadoEnvio[]> {
  const body = {
    id_tarea: datos.idTarea,
    descripcion_tarea: datos.descripcionTarea,
    materia: datos.materia,
    fecha_entrega: datos.fechaEntrega,
    detalles: datos.detalles,
  };

  try {
    const { data } = await axios.post(url, body, {
      headers: { "Content-Type": "application/json" },
      timeout: 120000,
    });
    return Array.isArray(data) ? data : [data];
  } catch (error: any) {
    console.error(
      "Error al enviar la tarea:",
      error.response?.data ?? error.message,
    );
    throw error;
  }
}