import supabase from '../services/supabase'
import type { GuardarTareaParams } from "../interfaces/tareaPersonalizada";

export async function GuardarTarea(p: GuardarTareaParams): Promise<number> {
  const { data, error } = await supabase.rpc("guardar_tarea", {
    p_descripcion: p.descripcion,
    p_fecha_inicio: p.fechaInicio,
    p_fecha_fin: p.fechaFin,
    p_id_docente_curso_detalle: p.idDocenteCursoDetalle,
    p_estado: p.estado,
    p_detalle: p.detalle,
  });

  if (error) {
    console.error("Error al guardar la tarea:", error);
    throw error;
  }

  return data as number; 
}