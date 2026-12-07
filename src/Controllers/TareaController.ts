import supabase from '../services/supabase'
import type {
  tareaGuardada,
  detalleTareaGuardado,
  detallePendiente,
} from "../interfaces/tareaGuardada";

// id = id_docente_curso_detalle (el valor del select de materia)
export async function ListaTareasPorMateria(
  idDocenteCursoDetalle: number,
): Promise<tareaGuardada[]> {
  const { data, error } = await supabase
    .from("tarea")
    .select("id_tarea, descripcion, fecha_inicio, fecha_fin, id_estado")
    .eq("id_docente_curso_detalle", idDocenteCursoDetalle)
    .order("id_tarea", { ascending: false });

  if (error) throw error;
  return (data ?? []) as tareaGuardada[];
}

export async function ListaDetalleTarea(
  idTarea: number,
): Promise<detalleTareaGuardado[]> {
  const { data, error } = await supabase
    .from("detalle_tarea")
    .select("id_detalle_tarea, matricula, descripcion, nota, enviada")
    .eq("id_tarea", idTarea)
    .order("matricula", { ascending: true });

  if (error) throw error;
  return (data ?? []) as detalleTareaGuardado[];
}

export async function EliminarTarea(idTarea: number): Promise<void> {
  const { error } = await supabase.rpc("eliminar_tarea", {
    p_id_tarea: idTarea,
  });
  if (error) throw error;
}

export async function EditarDetalleTarea(
  idDetalleTarea: number,
  descripcion: string,
): Promise<void> {
  const { error } = await supabase.rpc("editar_detalle_tarea", {
    p_id_detalle_tarea: idDetalleTarea,
    p_descripcion: descripcion,
  });
  if (error) throw error;
}

export async function CalificarDetalleTarea(
  idDetalleTarea: number,
  nota: number,
): Promise<void> {
  const { error } = await supabase.rpc("calificar_detalle_tarea", {
    p_id_detalle_tarea: idDetalleTarea,
    p_nota: nota,
  });
  if (error) throw error;
}

export async function ListaDetallesPendientes(
  idTarea: number,
): Promise<detallePendiente[]> {
  const { data, error } = await supabase
    .from("detalle_tarea")
    .select("id_detalle_tarea, matricula, descripcion")
    .eq("id_tarea", idTarea)
    .eq("enviada", false)
    .order("matricula", { ascending: true });

  if (error) throw error;
  return (data ?? []) as detallePendiente[];
}

export async function ConfirmarEnvioTarea(
  idTarea: number,
  idsDetalle: number[],
): Promise<void> {
  const { error } = await supabase.rpc("confirmar_envio_tarea", {
    p_id_tarea: idTarea,
    p_ids: idsDetalle,
  });
  if (error) throw error;
}