import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ListaTareasEstudiante } from "../Controllers/EstudiantetTareaController";
import type { TareaEstudiante } from "../interfaces/tareaEstudiante";
import { NombreDelUsuario } from "../Controllers/UsuarioController";

const PERIODO_ACTUAL = "26-27";

// Ajusta estas rutas a las de tu router
const RUTA_TAREAS_ESTUDIANTE = "/MenuPrincipal/Tareas";
const RUTA_ASIGNAR = "/MenuPrincipal/AsignarTarea";
const RUTA_ENVIAR = "/MenuPrincipal/EnviarTarea";

// "2026-12-10" -> "10/12/2026"
const formatearFecha = (fecha: string) => {
  const [anio, mes, dia] = fecha.split("-");
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : fecha;
};

// Arma el nombre sin depender de cómo se llamen los campos
const nombreCompleto = (usuario: unknown): string => {
  const u = (usuario ?? {}) as Record<string, unknown>;
  const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const partes = [
    texto(u.nombres) || texto(u.nombre),
    texto(u.apellidos) || texto(u.apellido),
  ].filter(Boolean);
  return partes.join(" ") || texto(u.nombre_completo);
};

const primerNombre = (nombre: string) => nombre.split(/\s+/)[0] ?? "";

const btnLink =
  "inline-flex h-10 items-center rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700";

function Bienvenida({ nombre, mensaje }: { nombre: string; mensaje: string }) {
  return (
    <section
      className="rounded-2xl p-6 text-white shadow-sm sm:p-8"
      style={{ backgroundImage: "linear-gradient(90deg, #0142be, #02a8e8)" }}
    >
      <p className="text-sm font-medium text-blue-100">
        Te damos la bienvenida a EduSmart AI
      </p>
      <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
        {nombre ? `¡Hola, ${nombre}!` : "¡Hola!"}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-blue-50 sm:text-base">
        {mensaje}
      </p>
    </section>
  );
}

// ---------- Vista del estudiante ----------
function HomeEstudiante({ matricula }: { matricula: string }) {
  const [tareas, setTareas] = useState<TareaEstudiante[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError(false);

    ListaTareasEstudiante(matricula, PERIODO_ACTUAL)
      .then((data) => {
        if (!cancelado) setTareas(data);
      })
      .catch((e) => {
        console.error("Error al cargar las tareas:", e);
        if (!cancelado) setError(true);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [matricula]);

  // Las 3 asignadas más recientemente (id_tarea crece con cada tarea nueva)
  const ultimas = useMemo(
    () => [...tareas].sort((a, b) => b.id_tarea - a.id_tarea).slice(0, 3),
    [tareas],
  );

  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-slate-800">
          Mis últimas tareas
        </h2>

        {cargando ? (
          <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
            Cargando tus tareas...
          </p>
        ) : error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-600">
            No se pudieron cargar tus tareas. Intenta recargar la página.
          </p>
        ) : ultimas.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
            Todavía no tienes tareas asignadas
          </p>
        ) : (
          ultimas.map((t) => (
            <article
              key={t.id_detalle_tarea}
              className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-base font-semibold uppercase tracking-wide text-blue-700">
                  {t.materia}
                </h3>
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700">
                  Entrega: {formatearFecha(t.fecha_fin)}
                </span>
              </div>

              <p className="mt-3 text-sm text-slate-700">
                <b className="text-slate-900">Profesor:</b>{" "}
                <span className="text-blue-700">{t.profesor || "—"}</span>
              </p>

              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                {t.descripcion_personal}
              </p>
            </article>
          ))
        )}
      </section>

      {/* Recomendación */}
      <section className="flex flex-col gap-3 rounded-lg border border-sky-200 bg-sky-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-700">
          {tareas.length > 3 && (
            <>Mostramos tus 3 tareas más recientes de {tareas.length}. </>
          )}
          Te recomendamos revisar la vista <b>Mis tareas</b>, donde puedes ver
          todas tus asignaciones con más detalle, junto con tus notas.
        </p>
        <Link to={RUTA_TAREAS_ESTUDIANTE} className={`${btnLink} shrink-0`}>
          Ir a Mis tareas
        </Link>
      </section>
    </>
  );
}

// ---------- Vista del docente ----------
function HomeDocente() {
  const accesos = [
    {
      titulo: "Asignar tarea",
      texto:
        "Describe la tarea y la IA genera una versión personalizada para cada estudiante, según su perfil e intereses.",
      ruta: RUTA_ASIGNAR,
      boton: "Asignar tarea",
    },
    {
      titulo: "Enviar tarea",
      texto:
        "Revisa o edita lo que se generó, envíalo por correo a tus estudiantes y califica el día de la fecha de entrega.",
      ruta: RUTA_ENVIAR,
      boton: "Ir a Enviar tarea",
    },
  ];

  return (
    <section className="grid gap-4 md:grid-cols-2">
      {accesos.map((a) => (
        <article
          key={a.titulo}
          className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-blue-700">{a.titulo}</h2>
          <p className="text-sm leading-relaxed text-slate-600">{a.texto}</p>
          <Link to={a.ruta} className={`${btnLink} self-start`}>
            {a.boton}
          </Link>
        </article>
      ))}
    </section>
  );
}

// ---------- Home ----------
function Home() {
  const { docente, estudiante } = useAuth();

  const matricula = estudiante?.matricula;
  const idDocente = docente?.id_docente;
  const esDocente = Boolean(idDocente);

  const [nombreDb, setNombreDb] = useState("");

  // El nombre sale de la tabla persona
  useEffect(() => {
    if (!matricula && !idDocente) return;
    let cancelado = false;

    NombreDelUsuario(matricula ? { matricula } : { idDocente })
      .then((n) => {
        if (!cancelado) setNombreDb(n);
      })
      .catch((e) => console.error("Error al cargar el nombre:", e));

    return () => {
      cancelado = true;
    };
  }, [matricula, idDocente]);

  const nombre = primerNombre(
    nombreCompleto(matricula ? estudiante : docente) || nombreDb,
  );

  return (
    <div className="flex flex-col gap-6">
      <Bienvenida
        nombre={nombre}
        mensaje={
          matricula
            ? "Aquí tienes un resumen de tus tareas más recientes. Revisa las fechas de entrega para organizarte mejor."
            : "Desde aquí puedes generar tareas personalizadas con inteligencia artificial, enviarlas a tus estudiantes y calificarlas."
        }
      />

      {matricula ? (
        <HomeEstudiante matricula={matricula} />
      ) : esDocente ? (
        <HomeDocente />
      ) : null}
    </div>
  );
}

export default Home;
