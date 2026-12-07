export interface TareaEstudiante {
  id_detalle_tarea: number;
  id_tarea: number;
  id_materia: number; // id_docente_curso_detalle
  materia: string;
  descripcion_general: string;
  descripcion_personal: string;
  fecha_fin: string; // YYYY-MM-DD
  nota: number | null;
  id_estado: number;
  profesor: string;
}