import supabase from '../services/supabase'

export async function NombreDelUsuario(params: {
  matricula?: string;
  idDocente?: number;
}): Promise<string> {
  const { data, error } = await supabase.rpc("nombre_del_usuario", {
    p_matricula: params.matricula ?? null,
    p_id_docente: params.idDocente ?? null,
  });

  if (error) throw error;
  return (data as string | null) ?? "";
}