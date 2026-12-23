import http from "./http";

const MAX_BULK_ENCUESTA_IDS = 2000;
const MAX_BULK_CONCURRENCIA = 3;

export const informesApi = {
  getProfesionalFacturacion: async (params = {}) => {
    const { data } = await http.get("/informes/profesionales-facturacion", { params });
    return {
      rows: Array.isArray(data?.rows) ? data.rows : [],
      resumen: data?.resumen || { totalPacientes: 0, totalCups: 0 },
    };
  },

  getIndicadoresSalud: async (params = {}) => {
    const { data } = await http.get("/informes/indicadores", { params });
    return {
      totalPacientes: Number(data?.totalPacientes || 0),
      totalEncuestas: Number(data?.totalEncuestas || 0),
      totalCaracterizados: Number(data?.totalCaracterizados || 0),
      indicadores: Array.isArray(data?.indicadores) ? data.indicadores : [],
      detalle: Array.isArray(data?.detalle) ? data.detalle : [],
    };
  },

  getPacientesAtendidosConvenio: async (params = {}) => {
    const { data } = await http.get("/informes/pacientes-atendidos", { params });
    return {
      periodo: data?.periodo || {},
      resumen: {
        totalPacientes: Number(data?.resumen?.totalPacientes || 0),
        totalAtenciones: Number(data?.resumen?.totalAtenciones || 0),
      },
      porEps: Array.isArray(data?.porEps) ? data.porEps : [],
      porComuna: Array.isArray(data?.porComuna) ? data.porComuna : [],
      porBarrio: Array.isArray(data?.porBarrio) ? data.porBarrio : [],
      // false cuando el API en ejecución es una versión anterior sin agrupación territorial.
      incluyeComunas: Array.isArray(data?.porComuna),
      pacientes: Array.isArray(data?.pacientes) ? data.pacientes : [],
    };
  },

  getAsignacionesCupsBulk: async (encuestaIds = []) => {
    const ids = Array.from(
      new Set((encuestaIds || []).map((id) => String(id || "").trim()).filter(Boolean))
    );
    if (!ids.length) {
      return { asignaciones: {} };
    }

    const chunks = [];
    for (let i = 0; i < ids.length; i += MAX_BULK_ENCUESTA_IDS) {
      chunks.push(ids.slice(i, i + MAX_BULK_ENCUESTA_IDS));
    }

    const asignaciones = {};
    for (let i = 0; i < chunks.length; i += MAX_BULK_CONCURRENCIA) {
      const respuestas = await Promise.all(
        chunks
          .slice(i, i + MAX_BULK_CONCURRENCIA)
          .map((chunk) => http.post("/informes/asignaciones-cups", { encuestaIds: chunk }))
      );
      respuestas.forEach(({ data }) => {
        if (data?.asignaciones && typeof data.asignaciones === "object") {
          Object.assign(asignaciones, data.asignaciones);
        }
      });
    }

    return { asignaciones };
  },
};
