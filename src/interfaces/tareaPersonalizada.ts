// interfaces/tareaPersonalizada.ts
export interface DatosTarea {
  descripcion: string;
  curso: string;
  idCurso: number;
  materia: string;
  idMateria: number;
  fecha: string;
}

export default interface tareaPersonalizada {
  matricula: string;
  estudiante: string;
  descripcion: string;
}

export interface ResultadoTarea {
  descripcion_tarea: string;
  materia: string;
  id_materia: number;
  fecha: string;
  listaTareaPorEstudiante: tareaPersonalizada[];
}

export interface GuardarTareaParams {
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  idDocenteCursoDetalle: number;
  estado: string;
  detalle: { matricula: string; descripcion: string }[];
}