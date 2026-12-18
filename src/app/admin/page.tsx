"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { urlMiniatura, rutaDeFoto } from "@/lib/fotos";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { HeaderApp } from "@/components/HeaderApp";

interface Resumen {
  usuarios: number;
  concesionarios_aprobados: number;
  concesionarios_pendientes: number;
  motos_activas: number;
  motos_publicadas: number;
  busquedas_activas: number;
  matches_total: number;
  matches_directos: number;
  matches_con_charla: number;
  matches_concretados: number;
  mensajes: number;
  oportunidades_activas: number;
  oportunidades_pendientes: number;
  denuncias_pendientes: number;
}

interface ConcesPendiente {
  id: string;
  nombre: string;
  cuit: string | null;
  telefono: string | null;
  provincia: string | null;
  email: string;
  solicitado: string;
}

interface OpPendiente {
  id: string;
  moto_txt: string;
  precio: number;
  motivo: string | null;
  vendedor: string;
  creada: string;
  precio_publicacion: number | null;
}

// Compara el contado pedido contra el valor pretendido de la publicación
function comparacionOp(o: OpPendiente) {
  if (o.precio_publicacion == null)
    return { txt: "la publicación no tiene valor pretendido", cls: "text-gris" };
  const pub = Number(o.precio_publicacion);
  const dif = Math.round(((pub - Number(o.precio)) / pub) * 100);
  const pubTxt = `pretende USD ${pub.toLocaleString("es-AR")} por el cambio`;
  if (dif > 0) return { txt: `${pubTxt} → contado ${dif}% más barato`, cls: "text-verde-ok font-semibold" };
  if (dif === 0) return { txt: `${pubTxt} → mismo precio, no baja nada`, cls: "text-ambar font-semibold" };
  return { txt: `${pubTxt} → ⚠️ contado ${-dif}% MÁS CARO`, cls: "text-rojo font-semibold" };
}

interface ConcesActivo {
  id: string;
  nombre: string;
  cuit: string | null;
  telefono: string | null;
  provincia: string | null;
  email: string;
  motos_activas: number;
}

interface MotoEntrega {
  id: string;
  moto_txt: string;
  dueno_nombre: string;
  email: string;
  telefono: string | null;
  provincia: string | null;
  fotos: number;
  estado: string;
  creado_el: string;
}

interface MatchAdmin {
  match_id: string;
  tipo: string;
  estado: string;
  creado_el: string;
  diferencia: number | null;
  notificado: boolean;
  moto_a: string;
  dueno_a: string;
  email_a: string;
  moto_b: string;
  dueno_b: string;
  email_b: string;
  concretado_por_txt: string | null;
}

interface CadenaAdmin {
  cadena_id: string;
  estado: string;
  creado_el: string;
  confirmaciones: number;
  notificado: boolean;
  moto_a: string;
  dueno_a: string;
  moto_b: string;
  dueno_b: string;
  moto_c: string;
  dueno_c: string;
}

// Etiqueta legible para el estado de un match
function estadoMatch(e: string) {
  if (e === "concretado") return { txt: "✓ Concretado", cls: "bg-[#E8F5EC] text-verde-ok" };
  if (e === "aceptado_por_uno") return { txt: "Aceptado por uno", cls: "bg-[#FDF1E3] text-ambar" };
  if (e === "activo") return { txt: "Activo", cls: "bg-[#EEF0F4] text-tinta2" };
  return { txt: e, cls: "bg-[#EEF0F4] text-tinta2" };
}

interface PedidoModelo {
  id: number;
  texto: string;
  nombre: string;
  email: string;
  telefono: string | null;
  creado_el: string;
}

interface Denuncia {
  id: number;
  motivo: string;
  autor: string;
  denunciado: string;
  moto_txt: string;
  creada: string;
}

export default function Admin() {
  const supabase = crearClienteNavegador();
  const [esAdmin, setEsAdmin] = useState<boolean | null>(null);
  const [nombre, setNombre] = useState<string | undefined>();
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [conces, setConces] = useState<ConcesPendiente[]>([]);
  const [concesActivos, setConcesActivos] = useState<ConcesActivo[]>([]);
  const [ops, setOps] = useState<OpPendiente[]>([]);
  const [denuncias, setDenuncias] = useState<Denuncia[]>([]);
  const [entregas, setEntregas] = useState<MotoEntrega[]>([]);
  const [matches, setMatches] = useState<MatchAdmin[]>([]);
  const [cadenas, setCadenas] = useState<CadenaAdmin[]>([]);
  const [verMatches, setVerMatches] = useState(false);
  const [pedidos, setPedidos] = useState<PedidoModelo[]>([]);
  const [generandoMinis, setGenerandoMinis] = useState(false);
  const [revocando, setRevocando] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");

  const cargar = useCallback(async () => {
    const [r, c, ca, o, d, me, ma, cd, pm] = await Promise.all([
      supabase.rpc("admin_resumen"),
      supabase.rpc("admin_concesionarios_pendientes"),
      supabase.rpc("admin_concesionarios_activos"),
      supabase.rpc("admin_oportunidades_pendientes"),
      supabase.rpc("admin_denuncias_pendientes"),
      supabase.rpc("admin_motos_entrega"),
      supabase.rpc("admin_matches"),
      supabase.rpc("admin_cadenas"),
      supabase.rpc("admin_pedidos_modelo"),
    ]);
    setResumen((r.data as Resumen) || null);
    setConces((c.data as ConcesPendiente[]) || []);
    setConcesActivos((ca.data as ConcesActivo[]) || []);
    setOps((o.data as OpPendiente[]) || []);
    setDenuncias((d.data as Denuncia[]) || []);
    // Si el SQL 9.9 todavía no corrió, esta llamada falla sin romper nada
    if (!me.error) setEntregas((me.data as MotoEntrega[]) || []);
    // Ídem con el SQL 10.2
    if (!ma.error) setMatches((ma.data as MatchAdmin[]) || []);
    if (!cd.error) setCadenas((cd.data as CadenaAdmin[]) || []);
    // Ídem con el SQL 11.4
    if (!pm.error) setPedidos((pm.data as PedidoModelo[]) || []);
  }, [supabase]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: soy }, { data: perfil }] = await Promise.all([
        supabase.rpc("soy_admin"),
        supabase.from("perfiles").select("nombre").eq("id", user.id).single(),
      ]);
      if (perfil) setNombre(perfil.nombre);
      setEsAdmin(!!soy);
      if (soy) cargar();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function avisar(t: string, ms = 4000) {
    setAviso(t);
    setTimeout(() => setAviso(""), ms);
  }

  async function aprobarConces(c: ConcesPendiente) {
    await supabase.rpc("admin_aprobar_concesionario", { p_id: c.id });
    avisar(`✓ ${c.nombre} aprobado como concesionario.`);
    cargar();
  }

  async function revocarConces(c: ConcesActivo) {
    await supabase.rpc("admin_revocar_concesionario", { p_id: c.id });
    setRevocando(null);
    avisar(`${c.nombre} dado de baja como concesionario (su cuenta sigue como particular).`);
    cargar();
  }

  async function aprobarOp(o: OpPendiente) {
    await supabase.rpc("admin_aprobar_oportunidad", { p_id: o.id });
    avisar(`✓ Oportunidad publicada: ${o.moto_txt}.`);
    cargar();
  }

  async function rechazarOp(o: OpPendiente) {
    await supabase.rpc("admin_rechazar_oportunidad", { p_id: o.id });
    avisar(`Oportunidad rechazada: ${o.moto_txt}.`);
    cargar();
  }

  // Mensaje listo para invitar al dueño de una moto oculta a publicarla
  function mensajePublicar(m: MotoEntrega) {
    const pasos = m.fotos > 0
      ? `entrá a motocambio.com.ar → Mi garage → ✏️ Editar → elegí "Publicada" → Guardar`
      : `entrá a motocambio.com.ar → Mi garage → ✏️ Editar → subile 2 o 3 fotos con el celular (apaisadas mejor) → elegí "Publicada" → Guardar`;
    return (
      `¡Hola ${m.dueno_nombre}! Te escribo de Motocambio 👋 Vi que cargaste tu ` +
      `${m.moto_txt} como oculta (moto de entrega) y quería avisarte que así no ` +
      `aparece en la vidriera ni la ven los interesados. Si la querés mostrar ` +
      `(consigue muchos más matches), ${pasos}. ¡Cualquier duda me escribís!`
    );
  }

  async function copiarMensaje(m: MotoEntrega) {
    try {
      await navigator.clipboard.writeText(mensajePublicar(m));
      avisar("📋 Mensaje copiado — pegalo en WhatsApp.");
    } catch {
      avisar("No se pudo copiar automáticamente.");
    }
  }

  async function resolverPedido(pd: PedidoModelo) {
    const { error } = await supabase.rpc("admin_resolver_pedido", { p_id: pd.id });
    if (error) avisar("No se pudo marcar: " + error.message);
    else {
      avisar("✓ Pedido resuelto.");
      cargar();
    }
  }

  // Genera las miniaturas que faltan de las fotos ya publicadas
  async function generarMiniaturas() {
    if (generandoMinis) return;
    setGenerandoMinis(true);
    let creadas = 0, existentes = 0, fallidas = 0;
    const { data } = await supabase.from("motos_publicas").select("fotos").limit(300);
    const todas = ((data as { fotos: string[] }[]) || []).flatMap((m) => m.fotos || []);
    for (const url of todas) {
      try {
        const mini = urlMiniatura(url);
        // ¿Ya hay miniatura? Si es de las chicas (400px de la 11.4),
        // la rehago en 800px para que se vea nítida en las tarjetas.
        const actual = await fetch(mini);
        if (actual.ok) {
          const bmpActual = await createImageBitmap(await actual.blob());
          if (Math.max(bmpActual.width, bmpActual.height) >= 700) { existentes++; continue; }
          const rutaVieja = rutaDeFoto(mini);
          if (rutaVieja) await supabase.storage.from("fotos").remove([rutaVieja]);
        }
        const resp = await fetch(url);
        if (!resp.ok) { fallidas++; continue; }
        const bitmap = await createImageBitmap(await resp.blob());
        const escala = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bitmap.width * escala);
        canvas.height = Math.round(bitmap.height * escala);
        canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob: Blob = await new Promise((res) =>
          canvas.toBlob((b) => res(b as Blob), "image/jpeg", 0.78)
        );
        const ruta = rutaDeFoto(mini);
        if (!ruta) { fallidas++; continue; }
        const { error } = await supabase.storage.from("fotos")
          .upload(ruta, blob, { contentType: "image/jpeg" });
        if (error) fallidas++;
        else creadas++;
      } catch {
        fallidas++;
      }
    }
    setGenerandoMinis(false);
    avisar(
      `🖼 Miniaturas: ${creadas} creadas · ${existentes} ya estaban` +
        (fallidas ? ` · ${fallidas} fallaron` : ""),
      10000
    );
  }

  async function resolverDenuncia(d: Denuncia, estado: "resuelta" | "descartada") {
    await supabase.rpc("admin_resolver_denuncia", { p_id: d.id, p_estado: estado });
    avisar(`Denuncia #${d.id} ${estado}.`);
    cargar();
  }

  const tiles = resumen
    ? [
        { n: resumen.usuarios, t: "Usuarios", e: "👤" },
        { n: resumen.motos_publicadas, t: "Motos publicadas", e: "🏍️" },
        { n: resumen.busquedas_activas, t: "Búsquedas", e: "🎯" },
        { n: resumen.matches_total, t: "Matches", e: "💘" },
        { n: resumen.matches_con_charla, t: "Con charla", e: "💬" },
        { n: resumen.matches_concretados, t: "Concretados", e: "🤝" },
        { n: resumen.mensajes, t: "Mensajes", e: "✉️" },
        { n: resumen.oportunidades_activas, t: "Oportunidades", e: "💰" },
        { n: resumen.concesionarios_aprobados, t: "Concesionarios", e: "🏪" },
      ]
    : [];

  return (
    <div className="min-h-screen bg-hueso">
      <HeaderApp nombre={nombre} />
      <main className="max-w-5xl mx-auto px-4 py-8 pb-24">
        {aviso && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-asfalto text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-xl z-50">
            {aviso}
          </div>
        )}

        {esAdmin === null ? (
          <p className="text-sm text-gris">Verificando acceso…</p>
        ) : !esAdmin ? (
          <div className="bg-white border border-linea rounded-2xl p-10 text-center max-w-md mx-auto mt-10">
            <p className="text-4xl mb-3">🔐</p>
            <p className="font-titulos font-extrabold text-lg">Solo para el equipo de Motocambio</p>
            <Link href="/garage" className="inline-block mt-5 bg-rojo text-white font-titulos font-extrabold rounded-xl px-6 py-3">
              Volver a mi garage →
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-titulos font-black text-3xl tracking-tight">⚙️ Administración</h1>
            <p className="text-gris mt-1 mb-6">El pulso de Motocambio, en vivo.</p>

            {/* Métricas */}
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
              {tiles.map((s) => (
                <div key={s.t} className="bg-white border border-linea rounded-xl p-3 text-center">
                  <p className="text-lg">{s.e}</p>
                  <p className="font-titulos font-black text-xl">{s.n}</p>
                  <p className="text-[10px] text-gris font-semibold leading-tight">{s.t}</p>
                </div>
              ))}
            </div>

            {/* Concesionarios pendientes */}
            <h2 className="font-titulos font-extrabold text-xl mt-8 mb-3">
              🏪 Concesionarios por aprobar {conces.length > 0 && (
                <span className="bg-rojo text-white text-xs rounded-full px-2 py-0.5 align-middle">{conces.length}</span>
              )}
            </h2>
            {conces.length === 0 ? (
              <p className="text-sm text-gris bg-white border border-linea rounded-xl p-4">Nada pendiente. ✓</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {conces.map((c) => (
                  <div key={c.id} className="bg-white border border-linea rounded-2xl p-4 flex items-center gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <p className="font-titulos font-extrabold text-[14px]">{c.nombre}</p>
                      <p className="text-xs text-gris">
                        CUIT {c.cuit || "—"} · {c.telefono || "sin teléfono"} · {c.provincia || "—"} · {c.email}
                      </p>
                    </div>
                    <button onClick={() => aprobarConces(c)}
                      className="bg-verde-ok text-white text-sm font-bold rounded-xl px-5 py-2.5">
                      ✓ Aprobar
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Concesionarios activos */}
            {concesActivos.length > 0 && (
              <>
                <h2 className="font-titulos font-extrabold text-xl mt-8 mb-3">
                  🏪 Concesionarios activos <span className="text-sm font-semibold text-gris">({concesActivos.length})</span>
                </h2>
                <div className="flex flex-col gap-2.5">
                  {concesActivos.map((c) => (
                    <div key={c.id} className="bg-white border border-linea rounded-2xl p-4 flex items-center gap-3 flex-wrap">
                      <div className="min-w-0 flex-1">
                        <p className="font-titulos font-extrabold text-[14px]">{c.nombre}</p>
                        <p className="text-xs text-gris">
                          CUIT {c.cuit || "—"} · {c.email} · {c.motos_activas} moto{Number(c.motos_activas) !== 1 ? "s" : ""} activa{Number(c.motos_activas) !== 1 ? "s" : ""}
                        </p>
                      </div>
                      {revocando === c.id ? (
                        <>
                          <span className="text-xs font-semibold text-tinta2">¿Seguro? Pierde insignia y leads.</span>
                          <button onClick={() => revocarConces(c)}
                            className="bg-rojo text-white text-xs font-bold rounded-xl px-4 py-2.5">
                            Sí, dar de baja
                          </button>
                          <button onClick={() => setRevocando(null)}
                            className="border-2 border-linea text-xs font-semibold rounded-xl px-4 py-2.5 text-tinta2">
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button onClick={() => setRevocando(c.id)}
                          className="border-2 border-linea text-xs font-semibold rounded-xl px-4 py-2.5 text-rojo hover:border-rojo">
                          Dar de baja
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Motos de entrega (no salen en la vidriera) */}
            <h2 className="font-titulos font-extrabold text-xl mt-8 mb-3">
              🔄 Motos de entrega{" "}
              <span className="text-sm font-semibold text-gris">({entregas.length})</span>
            </h2>
            {entregas.length === 0 ? (
              <p className="text-sm text-gris bg-white border border-linea rounded-xl p-4">
                Ninguna por ahora. Son las motos cargadas como parte de pago:
                no salen en la vidriera, pero el matching las ve.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {entregas.map((m) => (
                  <div key={m.id} className="bg-white border border-linea rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="min-w-0 sm:flex-1">
                      <p className="font-titulos font-extrabold text-[14px]">
                        {m.moto_txt}
                        {m.estado === "pausada" && (
                          <span className="ml-2 text-[11px] font-bold rounded-full px-2 py-0.5 bg-[#FDF1E3] text-ambar align-middle">
                            pausada
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-gris">
                        De <b>{m.dueno_nombre}</b> · {m.email}
                        {m.telefono ? ` · ${m.telefono}` : ""} · {m.provincia || "—"} ·{" "}
                        {m.fotos > 0 ? `${m.fotos} foto${m.fotos !== 1 ? "s" : ""}` : "sin fotos"} ·
                        cargada el {new Date(m.creado_el).toLocaleDateString("es-AR")}
                      </p>
                    </div>
                    {(
                      <div className="flex gap-2 w-full sm:w-auto shrink-0">
                        <a
                          href={`mailto:${m.email}?subject=${encodeURIComponent(
                            `Tu ${m.moto_txt} en Motocambio — ¿la publicamos?`
                          )}&body=${encodeURIComponent(mensajePublicar(m))}`}
                          className="flex-1 sm:flex-initial text-center border-2 border-linea text-xs font-semibold rounded-xl px-3 py-2.5 text-tinta2 hover:border-rojo whitespace-nowrap"
                        >
                          ✉️ Invitarlo
                        </a>
                        <button onClick={() => copiarMensaje(m)}
                          className="flex-1 sm:flex-initial text-center border-2 border-linea text-xs font-semibold rounded-xl px-3 py-2.5 text-tinta2 hover:border-rojo whitespace-nowrap">
                          📋 Copiar WhatsApp
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Modelos pedidos por los usuarios */}
            <h2 className="font-titulos font-extrabold text-xl mt-8 mb-3">
              🙋 Modelos pedidos {pedidos.length > 0 && (
                <span className="bg-rojo text-white text-xs rounded-full px-2 py-0.5 align-middle">{pedidos.length}</span>
              )}
            </h2>
            {pedidos.length === 0 ? (
              <p className="text-sm text-gris bg-white border border-linea rounded-xl p-4">
                Nada pendiente. Los usuarios piden modelos desde
                &quot;¿No encontrás el tuyo?&quot; al cargar su moto.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {pedidos.map((pd) => (
                  <div key={pd.id} className="bg-white border border-linea rounded-2xl p-4 flex items-center gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <p className="font-titulos font-extrabold text-[14px]">&quot;{pd.texto}&quot;</p>
                      <p className="text-xs text-gris">
                        Pide <b>{pd.nombre}</b> · {pd.email}
                        {pd.telefono ? ` · ${pd.telefono}` : ""} ·{" "}
                        {new Date(pd.creado_el).toLocaleDateString("es-AR")}
                      </p>
                    </div>
                    <a
                      href={`mailto:${pd.email}?subject=${encodeURIComponent(
                        "Ya agregamos tu modelo a Motocambio"
                      )}&body=${encodeURIComponent(
                        `¡Hola ${pd.nombre}! Ya está en el catálogo el modelo que nos pediste (${pd.texto}). Entrá a motocambio.com.ar/garage, cargá tu moto (o editala con ✏️ si ya la habías cargado con otro modelo) y elegilo de la lista. ¡Gracias por avisarnos!`
                      )}`}
                      className="border-2 border-linea text-xs font-semibold rounded-xl px-4 py-2.5 text-tinta2 hover:border-rojo"
                    >
                      ✉️ Avisarle
                    </a>
                    <button onClick={() => resolverPedido(pd)}
                      className="bg-verde-ok text-white text-xs font-bold rounded-xl px-4 py-2.5">
                      ✓ Resuelto
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Herramientas */}
            <div className="mt-8 bg-white border border-linea rounded-2xl p-4 flex items-center gap-3 flex-wrap">
              <div className="min-w-0 flex-1">
                <p className="font-titulos font-extrabold text-[14px]">🖼 Miniaturas de fotos</p>
                <p className="text-xs text-gris">
                  Las fotos nuevas generan su miniatura solas; este botón crea las
                  que faltan de las publicadas viejas (ahorra ancho de banda).
                </p>
              </div>
              <button onClick={generarMiniaturas} disabled={generandoMinis}
                className="border-2 border-linea text-xs font-semibold rounded-xl px-4 py-2.5 text-tinta2 hover:border-rojo disabled:opacity-60">
                {generandoMinis ? "Generando…" : "Generar faltantes"}
              </button>
            </div>

            {/* Matches y cadenas (solo lectura) */}
            <h2 className="font-titulos font-extrabold text-xl mt-8 mb-3">
              🤝 Matches{" "}
              <span className="text-sm font-semibold text-gris">
                ({matches.length}{cadenas.length > 0 ? ` + ${cadenas.length} en cadena` : ""})
              </span>
              {matches.length + cadenas.length > 0 && (
                <button onClick={() => setVerMatches(!verMatches)}
                  className="ml-3 text-xs font-semibold text-rojo align-middle underline underline-offset-2">
                  {verMatches ? "Ocultar" : "Ver todos"}
                </button>
              )}
            </h2>
            {matches.length + cadenas.length === 0 ? (
              <p className="text-sm text-gris bg-white border border-linea rounded-xl p-4">
                Todavía no hay matches. Aparecen solos cuando dos búsquedas se cruzan.
              </p>
            ) : !verMatches ? (
              <p className="text-sm text-gris bg-white border border-linea rounded-xl p-4">
                {matches.filter((m) => m.estado === "concretado").length} concretados ·{" "}
                {matches.filter((m) => m.estado === "aceptado_por_uno").length} aceptados por uno ·{" "}
                {matches.filter((m) => m.estado !== "concretado" && m.estado !== "aceptado_por_uno").length} activos
                {cadenas.length > 0 ? ` · ${cadenas.length} cadena${cadenas.length !== 1 ? "s" : ""} de a 3` : ""}.
                Tocá &quot;Ver todos&quot; para el detalle.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {matches.map((m) => {
                  const e = estadoMatch(m.estado);
                  return (
                    <div key={m.match_id} className="bg-white border border-linea rounded-2xl p-4">
                      <p className="font-titulos font-extrabold text-[14px]">
                        {m.moto_a} <span className="text-gris font-semibold">⇄</span> {m.moto_b}
                        <span className={`ml-2 text-[11px] font-bold rounded-full px-2 py-0.5 align-middle ${e.cls}`}>
                          {e.txt}
                        </span>
                      </p>
                      <p className="text-xs text-gris mt-0.5">
                        <b>{m.dueno_a}</b> ({m.email_a}) y <b>{m.dueno_b}</b> ({m.email_b})
                        {m.diferencia != null ? ` · dif. estimada USD ${Number(m.diferencia).toLocaleString("es-AR")}` : ""}
                        {" · "}del {new Date(m.creado_el).toLocaleDateString("es-AR")}
                        {m.estado === "concretado" && m.concretado_por_txt ? ` · lo marcó ${m.concretado_por_txt}` : ""}
                        {!m.notificado ? " · sin avisar aún" : ""}
                      </p>
                    </div>
                  );
                })}
                {cadenas.map((k) => (
                  <div key={k.cadena_id} className="bg-white border border-linea rounded-2xl p-4">
                    <p className="font-titulos font-extrabold text-[14px]">
                      {k.moto_a} <span className="text-gris font-semibold">→</span> {k.moto_b}{" "}
                      <span className="text-gris font-semibold">→</span> {k.moto_c}
                      <span className="ml-2 text-[11px] font-bold rounded-full px-2 py-0.5 align-middle bg-[#EEF0F4] text-tinta2">
                        Cadena · {k.confirmaciones}/3 confirmaron
                      </span>
                    </p>
                    <p className="text-xs text-gris mt-0.5">
                      <b>{k.dueno_a}</b>, <b>{k.dueno_b}</b> y <b>{k.dueno_c}</b> · estado: {k.estado}
                      {" · "}del {new Date(k.creado_el).toLocaleDateString("es-AR")}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Oportunidades pendientes */}
            <h2 className="font-titulos font-extrabold text-xl mt-8 mb-3">
              💰 Oportunidades por revisar {ops.length > 0 && (
                <span className="bg-rojo text-white text-xs rounded-full px-2 py-0.5 align-middle">{ops.length}</span>
              )}
            </h2>
            {ops.length === 0 ? (
              <p className="text-sm text-gris bg-white border border-linea rounded-xl p-4">Nada pendiente. ✓</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {ops.map((o) => (
                  <div key={o.id} className="bg-white border border-linea rounded-2xl p-4 flex items-center gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <p className="font-titulos font-extrabold text-[14px]">
                        {o.moto_txt} · USD {Number(o.precio).toLocaleString("es-AR")}
                      </p>
                      <p className="text-xs text-gris">
                        Vende {o.vendedor}{o.motivo ? ` · "${o.motivo}"` : ""} · sin referencia de precio cargada
                      </p>
                      <p className={`text-xs ${comparacionOp(o).cls}`}>
                        {comparacionOp(o).txt}
                      </p>
                    </div>
                    <button onClick={() => aprobarOp(o)}
                      className="bg-verde-ok text-white text-sm font-bold rounded-xl px-4 py-2.5">
                      ✓ Publicar
                    </button>
                    <button onClick={() => rechazarOp(o)}
                      className="border-2 border-linea text-sm font-semibold rounded-xl px-4 py-2.5 text-rojo">
                      ✕ Rechazar
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Denuncias */}
            <h2 className="font-titulos font-extrabold text-xl mt-8 mb-3">
              🚩 Denuncias {denuncias.length > 0 && (
                <span className="bg-rojo text-white text-xs rounded-full px-2 py-0.5 align-middle">{denuncias.length}</span>
              )}
            </h2>
            {denuncias.length === 0 ? (
              <p className="text-sm text-gris bg-white border border-linea rounded-xl p-4">Nada pendiente. ✓</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {denuncias.map((d) => (
                  <div key={d.id} className="bg-white border border-linea rounded-2xl p-4 flex items-center gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">&ldquo;{d.motivo}&rdquo;</p>
                      <p className="text-xs text-gris">
                        De {d.autor} · sobre {d.denunciado} · {d.moto_txt}
                      </p>
                    </div>
                    <button onClick={() => resolverDenuncia(d, "resuelta")}
                      className="bg-asfalto text-white text-xs font-bold rounded-xl px-4 py-2.5">
                      Resuelta
                    </button>
                    <button onClick={() => resolverDenuncia(d, "descartada")}
                      className="border-2 border-linea text-xs font-semibold rounded-xl px-4 py-2.5 text-tinta2">
                      Descartar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
