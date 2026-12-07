import supabase from '../services/supabase'
import type { FilaReporteDocente } from "../interfaces/reporteDocente";

export async function ReporteDocente(
  idDocente: number,
  idPeriodo: string,
): Promise<FilaReporteDocente[]> {
  const { data, error } = await supabase.rpc("reporte_docente", {
    p_id_docente: idDocente,
    p_id_periodo: idPeriodo,
  });

  if (error) throw error;
  return (data ?? []) as FilaReporteDocente[];
}