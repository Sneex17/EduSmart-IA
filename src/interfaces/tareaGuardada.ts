export interface tareaGuardada {
  id_tarea: number;
  descripcion: string;
  fecha_inicio: string;
  fecha_fin: string;
  id_estado: number;
}

export interface detalleTareaGuardado {
  id_detalle_tarea: number;
  matricula: string;
  descripcion: string;
  nota: number | null;
}