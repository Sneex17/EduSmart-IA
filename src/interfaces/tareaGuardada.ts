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
  enviada: boolean;
}

export interface detallePendiente {
  id_detalle_tarea: number;
  matricula: string;
  descripcion: string;
}

export interface resultadoEnvio {
  id_tarea: number;
  id_detalle_tarea: number;
  matricula: string;
  enviada: boolean;
}