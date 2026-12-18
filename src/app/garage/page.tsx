"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { HeaderApp } from "@/components/HeaderApp";
import { type ModeloCatalogo } from "@/components/Autocompletar";
import { SelectorModelo } from "@/components/SelectorModelo";
import { SeBuscan } from "@/components/SeBuscan";
import { ConsultasOportunidades } from "@/components/ConsultasOportunidades";
import { CC_MINIMO_PUBLICACION } from "@/reglas";
import { FotoMini } from "@/components/FotoMini";
import { nombrePublico } from "@/lib/nombres";

const PROVINCIAS = [
  "CABA", "Buenos Aires", "Córdoba", "Santa Fe", "Mendoza", "Tucumán",
  "Entre Ríos", "Salta", "Neuquén", "Río Negro", "Corrientes", "Misiones",
  "Chaco", "San Juan", "San Luis", "Jujuy", "La Pampa", "Otra",
];

const ACCESORIOS_COMUNES = [
  "Baúl trasero", "Maletas laterales", "Parabrisas alto", "Escape deportivo",
  "Luces auxiliares", "Defensas", "Cubre manos", "Puños calefaccionados",
  "Soporte GPS/celular", "Toma USB/12V", "Alarma", "Asiento confort",
  "Portaequipaje", "Cubiertas nuevas",
];

interface Moto {
  id: string;
  modelo_id: number;
  anio: number;
  km: number;
  precio_usd: number | null;
  provincia: string | null;
  dominio: string | null;
  visibilidad: string;
  estado: string;
  fotos: string[];
  accesorios: string[];
  entrega_visible: boolean;
}

interface BusquedaModelo {
  modelo_id: number;
}

interface Oportunidad {
  id: string;
  moto_id: string;
  precio_contado: number;
  motivo: string | null;
  vence_el: string;
  aprobada: boolean;
  mostrar_whatsapp: boolean;
}

interface RefPrecio {
  ref_min: number;
  ref_max: number;
}

interface MatchInfo {
  match_id: string;
  tipo: string;
  estado: string;
  creado_el: string;
  diferencia: number | null;
  mi_moto_id: string;
  mi_moto: string;
  otra_moto_id: string;
  otra_marca: string;
  otra_modelo: string;
  otra_anio: number;
  otra_km: number;
  otra_precio: number | null;
  otra_provincia: string | null;
  otra_fotos: string[];
  otra_accesorios: string[];
  otro_nombre: string;
  no_leidos: number;
  concretado_por: string | null;
}

// Una cadena de cambio (3 personas), vista desde este usuario.
interface CadenaInfo {
  cadena_id: string;
  estado: string;
  confirme: boolean;
  confirmaciones: number;
  mi_moto: string;
  recibo_marca: string;
  recibo_modelo: string;
  recibo_anio: number;
  recibo_km: number;
  recibo_provincia: string | null;
  recibo_fotos: string[];
  recibo_de: string;
  entrego_a: string;
  tercera_moto: string;
  no_leidos: number;
}

// Comprime una foto en el navegador antes de subirla (máx 1280px, JPEG)
async function comprimirFoto(archivo: File, lado = 1280, calidad = 0.8): Promise<Blob> {
  const img = document.createElement("img");
  const url = URL.createObjectURL(archivo);
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = rej;
    img.src = url;
  });
  const escala = Math.min(1, lado / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * escala);
  canvas.height = Math.round(img.height * escala);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(url);
  return new Promise((res) =>
    canvas.toBlob((b) => res(b as Blob), "image/jpeg", calidad)
  );
}

// Avisito bajo el selector de modelo: si el tuyo no está, escribinos.
function NotaFaltaModelo({
  total,
  onPedir,
}: {
  total: number;
  onPedir: (texto: string) => Promise<string | null>;
}) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState("");

  async function enviar() {
    if (!texto.trim() || enviando) return;
    setEnviando(true);
    setError("");
    const e = await onPedir(texto);
    setEnviando(false);
    if (e) setError(e);
    else setListo(true);
  }

  if (listo) {
    return (
      <p className="text-[13px] text-tinta2 bg-[#E9F7EF] border border-[#CDE4D4] rounded-lg px-3 py-2 mt-2 leading-relaxed">
        📬 <b>¡Pedido enviado!</b> Lo agregamos al catálogo a la brevedad
        (en general, en el día) y te avisamos por mail.
      </p>
    );
  }

  return (
    <div className="text-[13px] text-tinta2 bg-[#FDF7EC] border border-[#EFE3C8] rounded-lg px-3 py-2 mt-2 leading-relaxed">
      💡 Hay {total} modelos en el catálogo. <b>¿No encontrás el tuyo?</b>{" "}
      {!abierto ? (
        <button type="button" onClick={() => setAbierto(true)}
          className="text-rojo font-semibold underline underline-offset-2">
          Pedilo acá
        </button>
      ) : (
        <span className="block mt-1.5">
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={140}
            placeholder="Marca, modelo y cilindrada (ej.: RVM CZ 250 T Pro)"
            className="w-full border-2 border-linea rounded-lg px-2.5 py-1.5 text-[13px] bg-white outline-none focus:border-rojo"
          />
          <button type="button" onClick={enviar} disabled={enviando || !texto.trim()}
            className="mt-1.5 bg-rojo text-white text-xs font-bold rounded-lg px-4 py-1.5 disabled:opacity-50">
            {enviando ? "Enviando…" : "Pedir este modelo"}
          </button>
          {error && <span className="block text-rojo text-xs mt-1">{error}</span>}
        </span>
      )}{" "}
      {!abierto && "y lo agregamos en el día."}
    </div>
  );
}

export default function Garage() {
  const supabase = crearClienteNavegador();
  const [userId, setUserId] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [telefonoPerfil, setTelefonoPerfil] = useState("");
  const [guardandoTel, setGuardandoTel] = useState(false);
  const [telGuardado, setTelGuardado] = useState(false);
  const [tipoPerfil, setTipoPerfil] = useState("particular");
  const [esAdmin, setEsAdmin] = useState(false);
  const [catalogo, setCatalogo] = useState<ModeloCatalogo[]>([]);
  const [errorCatalogo, setErrorCatalogo] = useState("");
  const [motos, setMotos] = useState<Moto[]>([]);
  const [matches, setMatches] = useState<MatchInfo[]>([]);
  const [cadenas, setCadenas] = useState<CadenaInfo[]>([]);
  const [oportunidades, setOportunidades] = useState<Oportunidad[]>([]);
  const [aviso, setAviso] = useState("");

  // --- formulario de oportunidad (venta de contado) ---
  const [opFormMoto, setOpFormMoto] = useState<string | null>(null);
  const [opPrecio, setOpPrecio] = useState("");
  const [opMotivo, setOpMotivo] = useState("");
  const [opWhats, setOpWhats] = useState(false);
  const [cambiandoWhats, setCambiandoWhats] = useState<string | null>(null);
  const [telOpInline, setTelOpInline] = useState("");
  const [opRef, setOpRef] = useState<RefPrecio | null>(null);
  const [opRefCargada, setOpRefCargada] = useState(false);
  const [guardandoOp, setGuardandoOp] = useState(false);

  // --- formulario de alta de moto ---
  const [modeloSel, setModeloSel] = useState<ModeloCatalogo | null>(null);
  const [anio, setAnio] = useState("");
  const [km, setKm] = useState("");
  const [precio, setPrecio] = useState("");
  const [provincia, setProvincia] = useState("CABA");
  const [dominio, setDominio] = useState("");
  const [visibilidad, setVisibilidad] = useState<"publicada" | "entrega">("publicada");
  const [accesoriosSel, setAccesoriosSel] = useState<string[]>([]);
  const [otroAccesorio, setOtroAccesorio] = useState("");
  const [archivos, setArchivos] = useState<File[]>([]);
  const [guardandoMoto, setGuardandoMoto] = useState(false);
  const [confirmarSinFotos, setConfirmarSinFotos] = useState(false);
  const [hayVerticales, setHayVerticales] = useState(false);

  // Mira las fotos elegidas y avisa si alguna es vertical (en las
  // tarjetas de la vidriera se recortan feo).
  async function revisarOrientacion(files: File[]) {
    let verticales = 0;
    for (const f of files.slice(0, 6)) {
      try {
        const bmp = await createImageBitmap(f);
        if (bmp.height > bmp.width) verticales++;
        bmp.close();
      } catch {
        // si no se puede leer, no molestamos
      }
    }
    setHayVerticales(verticales > 0);
  }
  // --- edición de una moto ya cargada ---
  const [motoEditando, setMotoEditando] = useState<Moto | null>(null);
  const [fotosExistentes, setFotosExistentes] = useState<string[]>([]);
  const formRef = useRef<HTMLElement>(null);

  // --- búsqueda ---
  const [buscados, setBuscados] = useState<ModeloCatalogo[]>([]);
  const [tieneBusqueda, setTieneBusqueda] = useState(false);
  const [aceptos, setAceptos] = useState<string[]>([]);
  const [nuevoAcepto, setNuevoAcepto] = useState("");
  const [difMax, setDifMax] = useState("0");
  const [difMin, setDifMin] = useState("0");
  const [alcance, setAlcance] = useState<"pais" | "provincia">("pais");
  const [motoOfrecida, setMotoOfrecida] = useState<string>("");
  const [guardandoBusqueda, setGuardandoBusqueda] = useState(false);

  // El catálogo se carga SOLO e independiente del resto: es la pieza
  // crítica del matching y no puede fallar en silencio.
  const cargarCatalogo = useCallback(async (): Promise<ModeloCatalogo[]> => {
    setErrorCatalogo("");
    const { data, error } = await supabase
      .from("catalogo_modelos")
      .select("id, marca, modelo, categoria, cilindrada")
      .eq("activo", true)
      .order("marca")
      .order("modelo");
    if (error) {
      console.error("[Motocambio] Error cargando catálogo:", error);
      setErrorCatalogo(error.message);
      return [];
    }
    if (!data || data.length === 0) {
      console.warn("[Motocambio] Catálogo vacío");
      setErrorCatalogo("El catálogo llegó vacío.");
      return [];
    }
    setCatalogo(data as ModeloCatalogo[]);
    return data as ModeloCatalogo[];
  }, [supabase]);

  const cargarTodo = useCallback(async () => {
    // 1) Catálogo primero, con un reintento automático si falla
    let cat = await cargarCatalogo();
    if (cat.length === 0) {
      await new Promise((r) => setTimeout(r, 1500));
      cat = await cargarCatalogo();
    }

    // 2) Datos del usuario
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const [perfilR, motosR, busR, matchesR, opsR, cadenasR] = await Promise.all([
      supabase.from("perfiles").select("nombre, tipo, es_admin, telefono").eq("id", user.id).single(),
      supabase.from("motos").select("*").eq("dueno", user.id).neq("estado", "cambiada").order("creado_el"),
      supabase.from("busquedas").select("*, busqueda_modelos(modelo_id), busqueda_acepta(descripcion)").eq("usuario", user.id).eq("activa", true).limit(1),
      supabase.rpc("mis_matches"),
      supabase.from("oportunidades").select("*"),
      supabase.rpc("mis_cadenas"),
    ]);

    const misMotoIds = ((motosR.data as Moto[]) || []).map((m) => m.id);
    setOportunidades(
      ((opsR.data as Oportunidad[]) || []).filter((o) => misMotoIds.includes(o.moto_id))
    );

    if (perfilR.data) {
      setNombre(perfilR.data.nombre);
      setTelefonoPerfil(perfilR.data.telefono || "");
      // El celular que dejó al registrarse viaja en los metadatos del
      // usuario; la primera vez que entra lo paso a su perfil.
      const telMeta = ((user.user_metadata?.telefono as string) || "").trim();
      if (!perfilR.data.telefono && telMeta) {
        await supabase.from("perfiles").update({ telefono: telMeta }).eq("id", user.id);
        setTelefonoPerfil(telMeta);
      }
      setTipoPerfil(perfilR.data.tipo || "particular");
      setEsAdmin(!!perfilR.data.es_admin);
    }
    if (motosR.error) console.error("[Motocambio] Error cargando motos:", motosR.error);
    setMotos((motosR.data as Moto[]) || []);
    if (matchesR.error) console.error("[Motocambio] Error cargando matches:", matchesR.error);
    setMatches((((matchesR.data as MatchInfo[]) || [])).map((x) => ({ ...x, otro_nombre: nombrePublico(x.otro_nombre) })));
    // Las cadenas pueden no existir todavía en la base (hasta correr el SQL 9.6)
    if (!cadenasR.error) setCadenas((((cadenasR.data as CadenaInfo[]) || [])).map((k) => ({ ...k, recibo_de: nombrePublico(k.recibo_de), entrego_a: nombrePublico(k.entrego_a) })));

    const b = busR.data?.[0];
    setTieneBusqueda(!!b);
    if (b) {
      setDifMax(String(b.dif_max_pagar ?? 0));
      setDifMin(String(b.dif_min_recibir ?? 0));
      setAlcance(b.alcance);
      setMotoOfrecida(b.moto_ofrecida || "");
      const ids = (b.busqueda_modelos as BusquedaModelo[]).map((x) => x.modelo_id);
      setBuscados(cat.filter((m) => ids.includes(m.id)));
      setAceptos((b.busqueda_acepta as { descripcion: string }[]).map((x) => x.descripcion));
    }
  }, [supabase, cargarCatalogo]);

  useEffect(() => {
    cargarTodo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function avisar(texto: string, ms = 4000) {
    setAviso(texto);
    setTimeout(() => setAviso(""), ms);
  }

  // Pedido de modelo faltante: queda en la base y lo ve el admin
  async function pedirModelo(texto: string): Promise<string | null> {
    const { error } = await supabase.rpc("pedir_modelo", { p_texto: texto });
    return error ? error.message : null;
  }

  const nombreModelo = useCallback(
    (id: number) => {
      const m = catalogo.find((c) => c.id === id);
      return m ? `${m.marca} ${m.modelo}` : "Moto";
    },
    [catalogo]
  );

  async function guardarTelefono() {
    if (!userId) return;
    setGuardandoTel(true);
    const { error } = await supabase
      .from("perfiles")
      .update({ telefono: telefonoPerfil.trim() || null })
      .eq("id", userId);
    setGuardandoTel(false);
    if (!error) {
      setTelGuardado(true);
      setTimeout(() => setTelGuardado(false), 4000);
    }
  }

  function limpiarFormulario() {
    setModeloSel(null); setAnio(""); setKm(""); setPrecio(""); setDominio("");
    setVisibilidad("publicada"); setArchivos([]);
    setAccesoriosSel([]); setOtroAccesorio("");
    setMotoEditando(null); setFotosExistentes([]);
    setConfirmarSinFotos(false); setHayVerticales(false);
  }

  // ---------- EDICIÓN ----------
  function editarMoto(m: Moto) {
    setMotoEditando(m);
    setModeloSel(catalogo.find((c) => c.id === m.modelo_id) || null);
    setAnio(String(m.anio));
    setKm(String(m.km));
    setPrecio(m.precio_usd ? String(m.precio_usd) : "");
    setProvincia(m.provincia || "CABA");
    setDominio(m.dominio || "");
    setVisibilidad(m.visibilidad === "entrega" ? "entrega" : "publicada");
    setAccesoriosSel(m.accesorios || []);
    setFotosExistentes(m.fotos || []);
    setArchivos([]);
    setOtroAccesorio("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Convierte una URL pública del bucket en su ruta interna, para poder borrarla
  function rutaDeFoto(url: string): string | null {
    const parte = url.split("/object/public/fotos/")[1];
    return parte ? decodeURIComponent(parte) : null;
  }

  // ---------- ALTA / EDICIÓN DE MOTO ----------
  async function guardarMoto(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !modeloSel) {
      avisar("Elegí el modelo del catálogo (escribí y seleccioná de la lista).");
      return;
    }
    // Publicar en la vidriera exige el valor pretendido, en dólares
    // y dentro de lo razonable (la oculta puede ir sin precio).
    if (visibilidad === "publicada") {
      const p = parseInt(precio);
      if (!precio || !p) {
        avisar("Para publicar poné el valor pretendido en dólares (USD).");
        return;
      }
      if (p > 100000) {
        avisar(
          "⚠️ El valor pretendido va en DÓLARES y ese número parece estar en pesos. " +
            "Dividilo por la cotización y poné el valor en USD.",
          8000
        );
        return;
      }
      if (p < 300) {
        avisar("El valor va en dólares: revisá el número (mínimo USD 300).");
        return;
      }
    }

    // Publicar en la vidriera exige al menos una foto. La moto de
    // entrega puede ir sin foto: no sale en los listados.
    const sinFotos = motoEditando
      ? fotosExistentes.length === 0 && archivos.length === 0
      : archivos.length === 0;
    if (sinFotos && visibilidad === "publicada") {
      setConfirmarSinFotos(true);
      return;
    }
    setConfirmarSinFotos(false);
    setGuardandoMoto(true);

    // ----- Modo edición: actualizo la publicación existente -----
    if (motoEditando) {
      // Fotos que el usuario sacó: las borro del almacenamiento
      const borradas = (motoEditando.fotos || []).filter((u) => !fotosExistentes.includes(u));
      if (borradas.length) {
        const rutas = borradas.map(rutaDeFoto).filter((r): r is string => !!r);
        const conMinis = [...rutas, ...rutas.map((r) => r.replace(/\.jpg$/, "_th.jpg"))];
        if (rutas.length) await supabase.storage.from("fotos").remove(conMinis);
      }

      // Fotos nuevas: comprimo y subo hasta completar 6 — ANTES de
      // guardar, así nunca queda una moto publicada sin fotos.
      const nuevasUrls: string[] = [];
      const cupo = Math.max(0, 6 - fotosExistentes.length);
      for (let i = 0; i < Math.min(archivos.length, cupo); i++) {
        try {
          const blob = await comprimirFoto(archivos[i]);
          const ruta = `${userId}/${motoEditando.id}/e${Date.now()}-${i}.jpg`;
          const { error: errSubida } = await supabase.storage
            .from("fotos")
            .upload(ruta, blob, { contentType: "image/jpeg", upsert: true });
          if (!errSubida) {
            const { data: pub } = supabase.storage.from("fotos").getPublicUrl(ruta);
            nuevasUrls.push(pub.publicUrl);
            try {
              const mini = await comprimirFoto(archivos[i], 800, 0.78);
              await supabase.storage.from("fotos").upload(
                ruta.replace(/\.jpg$/, "_th.jpg"), mini,
                { contentType: "image/jpeg", upsert: true });
            } catch { /* sin miniatura, la grilla usa la foto completa */ }
          }
        } catch {
          // una foto que falla no frena la edición
        }
      }

      // Si eligió publicar pero ninguna foto pudo subirse, queda oculta
      const fotosFinales = [...fotosExistentes, ...nuevasUrls];
      const sinFotoAlFinal = fotosFinales.length === 0 && visibilidad === "publicada";
      const { error } = await supabase
        .from("motos")
        .update({
          modelo_id: modeloSel.id,
          anio: parseInt(anio),
          km: parseInt(km) || 0,
          precio_usd: precio ? parseInt(precio) : null,
          provincia,
          dominio: dominio.trim().toUpperCase() || null,
          visibilidad: sinFotoAlFinal ? "entrega" : visibilidad,
          accesorios: accesoriosSel,
          fotos: fotosFinales,
        })
        .eq("id", motoEditando.id);

      if (error) {
        setGuardandoMoto(false);
        avisar(
          error.message.includes("250") || error.message.includes("300")
            ? "Ese modelo es de menos de 250cc: solo puede quedar como moto de entrega."
            : "No se pudo guardar: " + error.message
        );
        return;
      }

      setGuardandoMoto(false);
      limpiarFormulario();
      if (sinFotoAlFinal) {
        avisar(
          "⚠️ Las fotos no se pudieron procesar, así que la moto quedó OCULTA. " +
            "Si son HEIC del iPhone, convertilas a JPG (o mandátelas por WhatsApp y guardalas). " +
            "Editá la moto, agregá las fotos y pasala a Publicada.",
          12000
        );
      } else {
        avisar("✓ Publicación actualizada.");
      }
      fetch("/api/notificar-matches", { method: "POST" }).catch(() => {});
      cargarTodo();
      return;
    }

    // ----- Modo alta: creo una publicación nueva -----
    // Nace oculta y recién pasa a publicada cuando al menos una foto
    // subió bien: así nunca queda una moto publicada sin fotos.
    const { data: nueva, error } = await supabase
      .from("motos")
      .insert({
        dueno: userId,
        modelo_id: modeloSel.id,
        anio: parseInt(anio),
        km: parseInt(km) || 0,
        precio_usd: precio ? parseInt(precio) : null,
        provincia,
        dominio: dominio.trim().toUpperCase() || null,
        visibilidad: "entrega",
        accesorios: accesoriosSel,
      })
      .select()
      .single();

    if (error || !nueva) {
      setGuardandoMoto(false);
      avisar(
        error?.message.includes("250") || error?.message.includes("300")
          ? "Ese modelo es de menos de 250cc: cargalo como moto de entrega."
          : "No se pudo guardar: " + (error?.message || "error")
      );
      return;
    }

    // Fotos: comprimir y subir (máx 6)
    const urls: string[] = [];
    for (let i = 0; i < Math.min(archivos.length, 6); i++) {
      try {
        const blob = await comprimirFoto(archivos[i]);
        const ruta = `${userId}/${nueva.id}/${i}.jpg`;
        const { error: errSubida } = await supabase.storage
          .from("fotos")
          .upload(ruta, blob, { contentType: "image/jpeg", upsert: true });
        if (!errSubida) {
          const { data: pub } = supabase.storage.from("fotos").getPublicUrl(ruta);
          urls.push(pub.publicUrl);
          // Miniatura liviana para las grillas (si falla, no frena nada)
          try {
            const mini = await comprimirFoto(archivos[i], 800, 0.78);
            await supabase.storage.from("fotos").upload(
              ruta.replace(/\.jpg$/, "_th.jpg"), mini,
              { contentType: "image/jpeg", upsert: true });
          } catch { /* sin miniatura, la grilla usa la foto completa */ }
        }
      } catch {
        // una foto que falla no frena el alta
      }
    }
    // Con las fotos arriba, recién ahí tomo la visibilidad elegida
    const quisoPublicar = visibilidad === "publicada";
    if (quisoPublicar && urls.length === 0) {
      setGuardandoMoto(false);
      limpiarFormulario();
      avisar(
        "⚠️ Las fotos no se pudieron procesar, así que tu moto quedó guardada pero OCULTA. " +
          "Si son HEIC del iPhone, convertilas a JPG (o mandátelas por WhatsApp y guardalas). " +
          "Editá la moto, agregá las fotos y pasala a Publicada.",
        12000
      );
      cargarTodo();
      return;
    }

    const { error: errFinal } = await supabase
      .from("motos")
      .update({ fotos: urls, visibilidad })
      .eq("id", nueva.id);
    if (errFinal) {
      setGuardandoMoto(false);
      avisar(
        errFinal.message.includes("250") || errFinal.message.includes("300")
          ? "Ese modelo es de menos de 250cc: quedó cargado como moto de entrega."
          : "Quedó cargada como oculta; no se pudo publicar: " + errFinal.message,
        8000
      );
      limpiarFormulario();
      cargarTodo();
      return;
    }

    setGuardandoMoto(false);
    limpiarFormulario();
    avisar("🎉 ¡Moto cargada! Ya está en el motor de matching.");
    fetch("/api/notificar-matches", { method: "POST" }).catch(() => {});
    cargarTodo();
  }

  // ---------- OPORTUNIDADES (venta de contado) ----------
  async function abrirFormOp(m: Moto) {
    setOpFormMoto(m.id);
    setOpPrecio("");
    setOpMotivo("");
    setOpWhats(false);
    setOpRef(null);
    setOpRefCargada(false);
    const { data } = await supabase
      .from("referencias_precio")
      .select("ref_min, ref_max")
      .eq("modelo_id", m.modelo_id)
      .eq("anio", m.anio)
      .maybeSingle();
    setOpRef((data as RefPrecio) || null);
    setOpRefCargada(true);
  }

  async function guardarOportunidad(m: Moto) {
    if (!opPrecio) return;
    // El contado tiene que bajar de verdad: al menos 5% menos que el
    // valor pretendido para el cambio (la base también lo controla).
    if (m.precio_usd) {
      const tope = Math.floor(Number(m.precio_usd) * 0.95);
      if (parseInt(opPrecio) > tope) {
        avisar(
          `Oportunidades es para vender de contado más barato que el cambio: pedís USD ${Number(m.precio_usd).toLocaleString("es-AR")} por la permuta, así que el contado puede ser como mucho USD ${tope.toLocaleString("es-AR")} (5% menos).`,
          9000
        );
        return;
      }
    }
    setGuardandoOp(true);
    const { error } = await supabase.from("oportunidades").insert({
      moto_id: m.id,
      precio_contado: parseInt(opPrecio),
      motivo: opMotivo.trim() || null,
      mostrar_whatsapp: opWhats && !!telefonoPerfil.trim(),
    });
    setGuardandoOp(false);
    if (error) {
      avisar(
        error.message.includes("por debajo de la referencia")
          ? error.message.replace(/^.*?Para/, "Para")
          : "No se pudo publicar: " + error.message
      );
      return;
    }
    setOpFormMoto(null);
    avisar(
      opRef
        ? "💰 ¡Publicada en Oportunidades! Dura 21 días."
        : "💰 Enviada. Como este modelo no tiene precio de referencia todavía, la revisamos y la aprobamos a mano."
    );
    cargarTodo();
  }

  // Prender o apagar el WhatsApp de una Oportunidad ya publicada
  async function alternarWhatsOp(op: Oportunidad) {
    if (cambiandoWhats) return;
    setCambiandoWhats(op.id);
    const { error } = await supabase.rpc("whatsapp_oportunidad", {
      p_moto: op.moto_id,
      p_mostrar: !op.mostrar_whatsapp,
    });
    setCambiandoWhats(null);
    if (error) avisar("No se pudo cambiar: " + error.message);
    else {
      avisar(op.mostrar_whatsapp
        ? "📵 Tu WhatsApp ya no se muestra en esa Oportunidad."
        : "📱 ¡Listo! Tu WhatsApp aparece en esa Oportunidad.");
      cargarTodo();
    }
  }

  // Cargar el celular y activar el WhatsApp en un solo paso
  async function guardarTelYMostrar(op: Oportunidad) {
    const tel = telOpInline.trim();
    if (!tel || cambiandoWhats) return;
    setCambiandoWhats(op.id);
    const { error: e1 } = await supabase
      .from("perfiles")
      .update({ telefono: tel })
      .eq("id", userId);
    if (e1) {
      setCambiandoWhats(null);
      avisar("No se pudo guardar el celular: " + e1.message);
      return;
    }
    setTelefonoPerfil(tel);
    const { error: e2 } = await supabase.rpc("whatsapp_oportunidad", {
      p_moto: op.moto_id,
      p_mostrar: true,
    });
    setCambiandoWhats(null);
    if (e2) avisar("El celular quedó guardado, pero no se pudo activar: " + e2.message);
    else {
      avisar("📱 ¡Listo! Tu WhatsApp aparece en esa Oportunidad.");
      setTelOpInline("");
      cargarTodo();
    }
  }

  // Mostrar u ocultar una moto de entrega en la sección "En parte de pago"
  async function alternarEntregaVisible(m: Moto) {
    const { error } = await supabase
      .from("motos")
      .update({ entrega_visible: !m.entrega_visible })
      .eq("id", m.id);
    if (error) avisar("No se pudo cambiar: " + error.message);
    else {
      avisar(m.entrega_visible
        ? "La moto ya no se muestra en 'En parte de pago'."
        : "🔄 ¡Listo! Tu moto aparece en la sección 'En parte de pago'.");
      cargarTodo();
    }
  }

  async function quitarOportunidad(op: Oportunidad) {
    await supabase.from("oportunidades").delete().eq("id", op.id);
    avisar("Oportunidad dada de baja.");
    cargarTodo();
  }

  async function pausarMoto(m: Moto) {
    const nuevo = m.estado === "activa" ? "pausada" : "activa";
    await supabase.from("motos").update({ estado: nuevo }).eq("id", m.id);
    avisar(nuevo === "pausada" ? "Moto pausada." : "Moto activada de nuevo.");
    cargarTodo();
  }

  // ---------- BÚSQUEDA ----------
  async function guardarBusqueda() {
    if (!userId) return;
    setGuardandoBusqueda(true);
    // Reemplazo simple: borro la búsqueda anterior y creo la nueva
    await supabase.from("busquedas").delete().eq("usuario", userId);
    const { data: nueva, error } = await supabase
      .from("busquedas")
      .insert({
        usuario: userId,
        moto_ofrecida: motoOfrecida || null,
        dif_max_pagar: parseInt(difMax) || 0,
        dif_min_recibir: parseInt(difMin) || 0,
        alcance,
      })
      .select()
      .single();
    if (!error && nueva) {
      if (buscados.length)
        await supabase.from("busqueda_modelos").insert(
          buscados.map((m) => ({ busqueda_id: nueva.id, modelo_id: m.id }))
        );
      if (aceptos.length)
        await supabase.from("busqueda_acepta").insert(
          aceptos.map((d) => ({ busqueda_id: nueva.id, descripcion: d }))
        );
      avisar("✓ Búsqueda guardada. El matching ya está cruzando tus datos.");
      fetch("/api/notificar-matches", { method: "POST" }).catch(() => {});
      cargarTodo();
    } else {
      avisar("No se pudo guardar la búsqueda: " + (error?.message || "error"));
    }
    setGuardandoBusqueda(false);
  }

  return (
    <div className="min-h-screen bg-hueso">
      <HeaderApp nombre={nombre} activo="garage" esConcesionario={tipoPerfil === "concesionario"} esAdmin={esAdmin} />
      <main className="max-w-5xl mx-auto px-4 py-8 pb-24">
        <h1 className="font-titulos font-black text-3xl tracking-tight">Mi garage</h1>
        <p className="text-gris mt-1 mb-7">
          Tu moto publicada y lo que estás buscando: con esas dos puntas se arma el match.
        </p>

        {aviso && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-asfalto text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-xl z-50">
            {aviso}
          </div>
        )}

        {errorCatalogo && (
          <div className="mb-6 bg-[#FBF0F1] border border-[#EED2D6] rounded-xl p-4 text-sm text-rojo flex items-center gap-3 flex-wrap">
            <span>
              ⚠️ No pudimos cargar el catálogo de modelos ({errorCatalogo}).
              Sin catálogo no se puede cargar una moto.
            </span>
            <button
              onClick={() => cargarCatalogo()}
              className="ml-auto bg-rojo text-white font-semibold rounded-lg px-4 py-2"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* ---------- CONSULTAS DE OPORTUNIDADES ---------- */}
        <ConsultasOportunidades />

        {/* ---------- TUS MATCHES ---------- */}
        <section className="mb-10">
          <h2 className="font-titulos font-extrabold text-xl mb-3">💘 Tus matches</h2>
          {matches.length === 0 ? (
            <p className="text-sm text-gris bg-white border border-linea rounded-xl p-5">
              Todavía no hay matches. Apenas aparezca una moto que buscás cuyo dueño
              se interese por la tuya, la vas a ver acá — y te avisamos por mail.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((mt) => (
                <div key={mt.match_id} className={`bg-white border-2 rounded-2xl overflow-hidden shadow-sm ${
                  mt.tipo === "directo" ? "border-verde-ok" : "border-linea"
                }`}>
                  <Link href={`/moto/${mt.otra_moto_id}`} title="Ver la moto completa">
                    {mt.otra_fotos?.length ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <FotoMini src={mt.otra_fotos[0]} className="h-36 w-full object-cover" />
                    ) : (
                      <div className="h-36 flex items-center justify-center text-5xl bg-gradient-to-br from-asfalto to-[#3A1F2B]">🏍️</div>
                    )}
                  </Link>
                  <div className="p-4">
    	            <div className="flex gap-1.5 flex-wrap">
                      <span className={`text-[11px] font-bold rounded-full px-2.5 py-0.5 ${
                        mt.tipo === "directo" ? "bg-[#E9F7EF] text-verde-ok" : "bg-[#FDF1E3] text-ambar"
                      }`}>
                        {mt.tipo === "directo" ? "🎯 Match directo" : "👀 Interés parcial"}
                      </span>
                      {mt.estado === "concretado" && (
                        <span className="text-[11px] font-bold rounded-full px-2.5 py-0.5 bg-verde-ok text-white">
                          🤝 Concretado
                        </span>
                      )}
                      {mt.estado === "aceptado_por_uno" && (
                        <span className="text-[11px] font-bold rounded-full px-2.5 py-0.5 bg-[#FDF1E3] text-ambar">
                          🤝 Falta confirmar
                        </span>
                      )}
                    </div>
                    <h3 className="font-titulos font-extrabold text-[15px] mt-2">
                      <Link href={`/moto/${mt.otra_moto_id}`} className="hover:text-rojo">
                        {mt.otra_marca} {mt.otra_modelo} · {mt.otra_anio}{" "}
                        <span className="text-[11px] font-bold text-rojo">Ver →</span>
                      </Link>
                    </h3>
                    <p className="text-xs text-gris mt-0.5">
                      {mt.otra_km.toLocaleString("es-AR")} km · {mt.otra_provincia}
                      {mt.otra_precio ? ` · USD ${Number(mt.otra_precio).toLocaleString("es-AR")}` : ""}
                    </p>
                    <p className="text-xs text-tinta2 mt-1.5">
                      De <b>{mt.otro_nombre}</b> — por tu <b>{mt.mi_moto}</b>
                      {mt.diferencia != null && Number(mt.diferencia) > 0
                        ? ` · dif. estimada USD ${Number(mt.diferencia).toLocaleString("es-AR")}`
                        : ""}
                    </p>
                    {mt.otra_accesorios?.length > 0 && (
                      <p className="text-[11px] text-tinta2 mt-1.5 bg-hueso rounded-lg px-2 py-1">
                        🧰 {mt.otra_accesorios.slice(0, 3).join(" · ")}
                        {mt.otra_accesorios.length > 3 ? ` · +${mt.otra_accesorios.length - 3} más` : ""}
                      </p>
                    )}
                    <Link
                      href={`/match/${mt.match_id}`}
                      className="mt-3 flex items-center justify-center gap-2 bg-asfalto hover:opacity-90 text-white text-sm font-titulos font-extrabold rounded-xl py-2.5"
                    >
                      💬 {Number(mt.no_leidos) > 0 ? "Responder" : "Chatear"}
                      {Number(mt.no_leidos) > 0 && (
                        <span className="bg-rojo text-white text-[11px] font-bold rounded-full px-2 py-0.5">
                          {mt.no_leidos} nuevo{Number(mt.no_leidos) > 1 ? "s" : ""}
                        </span>
                      )}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ---------- TUS CADENAS (solo si hay) ---------- */}
        {cadenas.length > 0 && (
          <section className="mb-10">
            <h2 className="font-titulos font-extrabold text-xl mb-1">🔁 Tus cadenas de cambio</h2>
            <p className="text-sm text-gris mb-3">
              El cambio no cerraba entre dos, pero sí entre tres: cada uno entrega
              su moto y recibe la que buscaba.
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cadenas.map((cd) => (
                <div key={cd.cadena_id} className={`bg-white border-2 rounded-2xl overflow-hidden shadow-sm ${
                  cd.estado === "concretada" ? "border-verde-ok" : "border-linea"
                }`}>
                  {cd.recibo_fotos?.length ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <FotoMini src={cd.recibo_fotos[0]} className="h-36 w-full object-cover" />
                  ) : (
                    <div className="h-36 flex items-center justify-center text-5xl bg-gradient-to-br from-asfalto to-[#3A1F2B]">🏍️</div>
                  )}
                  <div className="p-4">
                    <div className="flex gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold rounded-full px-2.5 py-0.5 bg-asfalto text-white">
                        🔁 Cadena de 3
                      </span>
                      {cd.estado === "concretada" ? (
                        <span className="text-[11px] font-bold rounded-full px-2.5 py-0.5 bg-verde-ok text-white">
                          🤝 Concretada
                        </span>
                      ) : cd.confirmaciones > 0 ? (
                        <span className="text-[11px] font-bold rounded-full px-2.5 py-0.5 bg-[#FDF1E3] text-ambar">
                          🤝 {cd.confirmaciones} de 3 confirmaron
                        </span>
                      ) : null}
                    </div>
                    <h3 className="font-titulos font-extrabold text-[15px] mt-2">
                      Recibís: {cd.recibo_marca} {cd.recibo_modelo} · {cd.recibo_anio}
                    </h3>
                    <p className="text-xs text-gris mt-0.5">
                      {Number(cd.recibo_km).toLocaleString("es-AR")} km
                      {cd.recibo_provincia ? ` · ${cd.recibo_provincia}` : ""} · de <b>{cd.recibo_de}</b>
                    </p>
                    <p className="text-xs text-tinta2 mt-1.5">
                      Tu <b>{cd.mi_moto}</b> va para <b>{cd.entrego_a}</b>, y su{" "}
                      <b>{cd.tercera_moto}</b> cierra el círculo.
                    </p>
                    <Link
                      href={`/cadena/${cd.cadena_id}`}
                      className="mt-3 flex items-center justify-center gap-2 bg-asfalto hover:opacity-90 text-white text-sm font-titulos font-extrabold rounded-xl py-2.5"
                    >
                      💬 {Number(cd.no_leidos) > 0 ? "Responder" : "Chat de a tres"}
                      {Number(cd.no_leidos) > 0 && (
                        <span className="bg-rojo text-white text-[11px] font-bold rounded-full px-2 py-0.5">
                          {cd.no_leidos} nuevo{Number(cd.no_leidos) > 1 ? "s" : ""}
                        </span>
                      )}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ---------- MIS MOTOS ---------- */}
        <section className="mb-10">
          <h2 className="font-titulos font-extrabold text-xl mb-3">🏍️ Mis motos</h2>
          {/* Avisos sobre motos ocultas: publicables escondidas, o
              chicas que pueden mostrarse en "En parte de pago" */}
          {motos
            .filter((m) => m.visibilidad === "entrega" && m.estado === "activa")
            .map((m) => {
              const cc = catalogo.find((c) => c.id === m.modelo_id)?.cilindrada ?? 0;
              if (cc >= CC_MINIMO_PUBLICACION) {
                return (
                  <div key={`aviso-${m.id}`} className="mb-3 bg-[#FDF1E3] border border-[#EFD9BB] rounded-xl px-4 py-3 text-sm text-tinta2 flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <span className="flex-1">
                      ⚠️ Tu <b>{nombreModelo(m.modelo_id)}</b> está <b>oculta</b>: nadie
                      la ve en la vidriera y pierde matches.{" "}
                      {m.fotos?.length
                        ? "Pasala a Publicada y empezá a recibir ofertas."
                        : "Subile un par de fotos y pasala a Publicada."}
                    </span>
                    <button onClick={() => editarMoto(m)}
                      className="shrink-0 bg-rojo text-white text-xs font-bold rounded-xl px-4 py-2.5">
                      ✏️ Publicarla
                    </button>
                  </div>
                );
              }
              if (!m.entrega_visible && (m.fotos?.length ?? 0) > 0 && tieneBusqueda) {
                return (
                  <div key={`aviso-${m.id}`} className="mb-3 bg-[#EDF0FA] border border-[#CBD5F0] rounded-xl px-4 py-3 text-sm text-tinta2 flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <span className="flex-1">
                      🔄 Tu <b>{nombreModelo(m.modelo_id)}</b> puede aparecer en{" "}
                      <b>&quot;En parte de pago&quot;</b>, para que la vean los dueños
                      de las motos que buscás. Es gratis y lo apagás cuando quieras.
                    </span>
                    <button onClick={() => alternarEntregaVisible(m)}
                      className="shrink-0 bg-[#3D5AA9] text-white text-xs font-bold rounded-xl px-4 py-2.5">
                      🔄 Mostrarla
                    </button>
                  </div>
                );
              }
              return null;
            })}
          {motos.length === 0 ? (
            <div className="bg-white border-2 border-linea rounded-2xl p-6">
              <p className="font-titulos font-extrabold text-lg">
                👋 ¡Bienvenido{nombre ? `, ${nombre}` : ""}! Tu garage está listo.
              </p>
              <p className="text-sm text-gris mt-1 mb-4">
                Mirá lo que la gente está buscando ahora mismo — quizás tenés
                una de estas guardada:
              </p>
              <SeBuscan logueado compacto />
              <div className="flex flex-wrap gap-3">
                <a href="#cargar-moto"
                  className="bg-rojo hover:bg-rojo-oscuro text-white font-titulos font-extrabold rounded-xl px-6 py-3">
                  🏍️ Publicar mi moto
                </a>
                <a href="#que-busco"
                  className="border-2 border-linea hover:border-rojo bg-white font-titulos font-extrabold rounded-xl px-6 py-3 text-tinta2">
                  🎯 Contar qué busco
                </a>
              </div>
              <div className="mt-5 bg-hueso border border-linea rounded-xl p-4">
                <p className="text-sm font-semibold">
                  📱 ¿Querés que te ayudemos por WhatsApp? <span className="font-normal text-gris">(opcional)</span>
                </p>
                <p className="text-xs text-gris mt-0.5 mb-2.5">
                  Solo para ayudarte con tu cuenta. <b>Nunca se publica ni se
                  muestra a otros usuarios.</b>
                </p>
                <div className="flex gap-2 flex-wrap">
                  <input type="tel" value={telefonoPerfil}
                    onChange={(e) => setTelefonoPerfil(e.target.value)}
                    placeholder="Ej: 11 1234-5678"
                    className="flex-1 min-w-[180px] border-2 border-linea rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-rojo bg-white" />
                  <button type="button" onClick={guardarTelefono} disabled={guardandoTel}
                    className="bg-asfalto hover:opacity-90 text-white font-titulos font-extrabold rounded-xl px-5 py-2.5 text-sm disabled:opacity-60">
                    {guardandoTel ? "Guardando…" : telGuardado ? "✓ Guardado" : "Guardar"}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {motos.map((m) => (
                <div key={m.id} className="bg-white border border-linea rounded-2xl overflow-hidden shadow-sm">
                  {m.fotos?.length ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <FotoMini src={m.fotos[0]} className="h-36 w-full object-cover" />
                  ) : (
                    <div className="h-36 flex items-center justify-center text-5xl bg-gradient-to-br from-asfalto to-[#3A1F2B]">🏍️</div>
                  )}
                  <div className="p-4">
                    <h3 className="font-titulos font-extrabold text-[15px]">
                      {nombreModelo(m.modelo_id)} · {m.anio}
                    </h3>
                    <p className="text-xs text-gris mt-0.5">
                      {m.km.toLocaleString("es-AR")} km · {m.provincia}
                      {m.precio_usd ? ` · USD ${m.precio_usd.toLocaleString("es-AR")}` : ""}
                    </p>
                    {!m.fotos?.length && (
                      <p className="text-[11px] text-tinta2 mt-1.5 bg-[#FDF1E3] border border-[#EFD9BB] rounded-lg px-2 py-1.5">
                        📷 <b>Sin fotos.</b> Agregale con ✏️ Editar: las
                        publicaciones con fotos matchean mucho más.
                      </p>
                    )}
                    {m.accesorios?.length > 0 && (
                      <p className="text-[11px] text-tinta2 mt-1.5 bg-hueso rounded-lg px-2 py-1">
                        🧰 {m.accesorios.slice(0, 3).join(" · ")}
                        {m.accesorios.length > 3 ? ` · +${m.accesorios.length - 3} más` : ""}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                      <span className={`text-[11px] font-bold rounded-full px-2.5 py-0.5 ${
                        m.visibilidad === "publicada" ? "bg-[#E9F7EF] text-verde-ok" : "bg-[#EDF0FA] text-[#3D5AA9]"
                      }`}>
                        {m.visibilidad === "publicada" ? "Publicada" : "Moto de entrega"}
                      </span>
                      {m.estado === "pausada" && (
                        <span className="text-[11px] font-bold rounded-full px-2.5 py-0.5 bg-[#FDF1E3] text-ambar">Pausada</span>
                      )}
                      {m.visibilidad === "entrega" && m.estado === "activa" && (
                        m.fotos?.length ? (
                          <button
                            onClick={() => alternarEntregaVisible(m)}
                            className={`text-[11px] font-bold rounded-full px-2.5 py-0.5 border ${
                              m.entrega_visible
                                ? "bg-[#E9F7EF] text-verde-ok border-verde-ok"
                                : "bg-white text-tinta2 border-linea hover:border-rojo"
                            }`}
                            title="La sección 'En parte de pago' muestra tu moto a quienes podrían aceptarla en un cambio. Requiere que tengas una búsqueda activa de una +250."
                          >
                            {m.entrega_visible ? "🔄 Visible en parte de pago ✓" : "🔄 Mostrarla en parte de pago"}
                          </button>
                        ) : (
                          <span className="text-[11px] text-gris">
                            📷 Con fotos podés mostrarla en &quot;En parte de pago&quot;
                          </span>
                        )
                      )}
                      <button
                        onClick={() => editarMoto(m)}
                        className="ml-auto text-xs font-bold text-rojo hover:underline"
                      >
                        ✏️ Editar
                      </button>
                      <button
                        onClick={() => pausarMoto(m)}
                        className="text-xs font-semibold text-gris hover:text-rojo"
                      >
                        {m.estado === "activa" ? "Pausar" : "Reactivar"}
                      </button>
                    </div>

                    {/* --- Oportunidad (venta de contado) --- */}
                    {(() => {
                      const op = oportunidades.find((o) => o.moto_id === m.id);
                      if (op) {
                        const dias = Math.max(0, Math.ceil((new Date(op.vence_el + "T23:59:59").getTime() - Date.now()) / 86400000));
                        return (
                          <div className={`mt-2.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold flex items-center gap-2 flex-wrap ${
                            op.aprobada ? "bg-[#E9F7EF] text-verde-ok" : "bg-[#FDF1E3] text-ambar"
                          }`}>
                            <span>
                              💰 {op.aprobada
                                ? `En Oportunidades · USD ${Number(op.precio_contado).toLocaleString("es-AR")} · ⏳ ${dias} día${dias !== 1 ? "s" : ""}`
                                : `Pendiente de revisión · USD ${Number(op.precio_contado).toLocaleString("es-AR")}`}
                            </span>
                            <button onClick={() => quitarOportunidad(op)} className="ml-auto text-rojo font-bold hover:underline">
                              Quitar
                            </button>
                            <span className="w-full flex items-center gap-2 flex-wrap font-normal text-tinta2">
                              {telefonoPerfil.trim() ? (
                                <button
                                  onClick={() => alternarWhatsOp(op)}
                                  disabled={cambiandoWhats === op.id}
                                  className="underline underline-offset-2 font-semibold disabled:opacity-60"
                                >
                                  {cambiandoWhats === op.id
                                    ? "Cambiando…"
                                    : op.mostrar_whatsapp
                                    ? "📱 Tu WhatsApp se muestra — tocá para ocultarlo"
                                    : "📱 Mostrar mi WhatsApp en esta publicación"}
                                </button>
                              ) : (
                                <>
                                  <span>📱 ¿Querés que te contacten por WhatsApp?</span>
                                  <input
                                    type="tel"
                                    value={telOpInline}
                                    onChange={(e) => setTelOpInline(e.target.value)}
                                    placeholder="Tu celular (ej.: 11 5555 5555)"
                                    className="border border-linea rounded-lg px-2 py-1 bg-white text-[11px] w-44"
                                  />
                                  <button
                                    onClick={() => guardarTelYMostrar(op)}
                                    disabled={!telOpInline.trim() || cambiandoWhats === op.id}
                                    className="bg-rojo text-white font-bold rounded-lg px-2.5 py-1 disabled:opacity-50"
                                  >
                                    {cambiandoWhats === op.id ? "Guardando…" : "Mostrarlo"}
                                  </button>
                                </>
                              )}
                            </span>
                          </div>
                        );
                      }
                      if (m.estado !== "activa") return null;
                      if (opFormMoto === m.id) {
                        return (
                          <div className="mt-2.5 bg-hueso rounded-xl p-3">
                            <p className="text-xs font-bold text-tinta2">💰 Vender de contado en Oportunidades</p>
                            <p className="text-[11px] text-gris mt-0.5">
                              {!opRefCargada
                                ? "Buscando el precio de referencia…"
                                : opRef
                                ? `Referencia: USD ${Number(opRef.ref_min).toLocaleString("es-AR")} – ${Number(opRef.ref_max).toLocaleString("es-AR")}. Para entrar tiene que ser menor a USD ${Number(opRef.ref_min).toLocaleString("es-AR")}.`
                                : "Este modelo/año no tiene referencia todavía: la revisamos a mano antes de publicarla."}
                            </p>
                            {m.precio_usd ? (
                              <p className="text-[11px] text-gris mt-0.5">
                                Pedís USD {Number(m.precio_usd).toLocaleString("es-AR")} por el cambio →
                                el contado puede ser como mucho{" "}
                                <b>USD {Math.floor(Number(m.precio_usd) * 0.95).toLocaleString("es-AR")}</b> (5% menos).
                              </p>
                            ) : null}
                            <input
                              type="number" min={1} value={opPrecio}
                              onChange={(e) => setOpPrecio(e.target.value)}
                              placeholder="Precio de contado (USD)"
                              className="mt-2 w-full border-2 border-linea rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-rojo"
                            />
                            <input
                              value={opMotivo}
                              onChange={(e) => setOpMotivo(e.target.value)}
                              placeholder="Motivo (opcional — ej.: me voy del país)"
                              maxLength={120}
                              className="mt-2 w-full border-2 border-linea rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-rojo"
                            />
                            {telefonoPerfil.trim() ? (
                              <label className="mt-2 flex items-start gap-2 text-[12px] text-tinta2 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={opWhats}
                                  onChange={(e) => setOpWhats(e.target.checked)}
                                  className="mt-0.5 accent-[#C8102E]"
                                />
                                <span>
                                  📱 Mostrar mi WhatsApp (<b>{telefonoPerfil}</b>) en esta
                                  publicación, para que me contacten directo. Solo vale
                                  para esta Oportunidad.
                                </span>
                              </label>
                            ) : (
                              <p className="mt-2 text-[11px] text-gris">
                                💡 Si cargás tu celular en <b>Mi perfil</b> (más abajo en esta
                                página), podés elegir mostrarlo acá para que te contacten
                                directo por WhatsApp.
                              </p>
                            )}
                            <div className="flex gap-2 mt-2">
                              <button
                                onClick={() => guardarOportunidad(m)}
                                disabled={guardandoOp || !opPrecio}
                                className="flex-1 bg-rojo text-white text-xs font-bold rounded-lg py-2 disabled:opacity-50"
                              >
                                {guardandoOp ? "Publicando…" : "Publicar"}
                              </button>
                              <button
                                onClick={() => setOpFormMoto(null)}
                                className="flex-1 border-2 border-linea text-xs font-semibold rounded-lg py-2 text-tinta2 bg-white"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        );
                      }
                      return (
                        <button
                          onClick={() => abrirFormOp(m)}
                          className="mt-2.5 w-full text-[11px] font-bold text-tinta2 border border-linea rounded-lg py-1.5 hover:border-verde-ok hover:text-verde-ok"
                        >
                          💰 Vender de contado en Oportunidades
                        </button>
                      );
                    })()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="grid gap-8 lg:grid-cols-2 items-start">
          {/* ---------- CARGAR MOTO ---------- */}
          <section id="cargar-moto" ref={formRef} className={`min-w-0 bg-white border rounded-2xl shadow-sm p-6 scroll-mt-24 ${motoEditando ? "border-rojo border-2" : "border-linea"}`}>
            <h2 className="font-titulos font-extrabold text-xl mb-1">
              {motoEditando ? "✏️ Editar publicación" : "➕ Cargar una moto"}
            </h2>
            <p className="text-sm text-gris mb-5">
              {motoEditando
                ? `Estás editando tu ${nombreModelo(motoEditando.modelo_id)}. Cambiá lo que quieras y guardá.`
                : "Elegí el modelo del catálogo — así el matching nunca falla."}
            </p>
            <form onSubmit={guardarMoto} className="flex flex-col gap-4">
              <div>
                <label className="text-sm font-semibold">Modelo</label>
                {modeloSel ? (
                  <div className="mt-1 flex items-center gap-2 bg-hueso border-2 border-linea rounded-xl px-3.5 py-2.5">
                    <b className="text-sm">
                      {modeloSel.marca} {modeloSel.modelo}
                    </b>
                    <span className="text-xs text-gris">· {modeloSel.cilindrada} cc</span>
                    <button type="button" onClick={() => setModeloSel(null)} className="ml-auto text-rojo font-bold">✕</button>
                  </div>
                ) : (
                  <div className="mt-1">
                    <SelectorModelo catalogo={catalogo} onElegir={setModeloSel} />
                    {catalogo.length > 0 && <NotaFaltaModelo total={catalogo.length} onPedir={pedirModelo} />}
                  </div>
                )}
                {modeloSel && modeloSel.cilindrada < CC_MINIMO_PUBLICACION && (
                  <p className="text-xs text-ambar mt-1.5">
                    Este modelo es de menos de 250cc: solo puede cargarse como <b>moto de entrega</b>.
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-semibold">
                  Año
                  <input required type="number" min={1980} max={2027} value={anio} onChange={(e) => setAnio(e.target.value)}
                    className="mt-1 w-full border-2 border-linea rounded-xl px-3.5 py-2.5 font-normal outline-none focus:border-rojo" placeholder="2021" />
                </label>
                <label className="text-sm font-semibold">
                  Kilómetros
                  <input required type="number" min={0} value={km} onChange={(e) => setKm(e.target.value)}
                    className="mt-1 w-full border-2 border-linea rounded-xl px-3.5 py-2.5 font-normal outline-none focus:border-rojo" placeholder="15000" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-semibold">
                  Valor pretendido (en dólares)
                  <input type="number" min={0} value={precio} onChange={(e) => setPrecio(e.target.value)}
                    className="mt-1 w-full border-2 border-linea rounded-xl px-3.5 py-2.5 font-normal outline-none focus:border-rojo" placeholder="9000" />
                  <span className="block text-[11px] font-normal text-gris mt-0.5">
                    En USD, no en pesos. Obligatorio para publicar.
                  </span>
                </label>
                <label className="text-sm font-semibold">
                  Provincia
                  <select value={provincia} onChange={(e) => setProvincia(e.target.value)}
                    className="mt-1 w-full border-2 border-linea rounded-xl px-3.5 py-2.5 font-normal bg-white outline-none focus:border-rojo">
                    {PROVINCIAS.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </label>
              </div>
              <label className="text-sm font-semibold">
                Dominio (patente) — privado, nunca se muestra
                <input value={dominio} onChange={(e) => setDominio(e.target.value)}
                  className="mt-1 w-full border-2 border-linea rounded-xl px-3.5 py-2.5 font-normal uppercase outline-none focus:border-rojo" placeholder="A123BCD" />
              </label>
              <div className="text-sm font-semibold">
                Visibilidad
                <div className="mt-1.5 flex gap-2">
                  <button type="button" onClick={() => setVisibilidad("publicada")}
                    disabled={!!modeloSel && modeloSel.cilindrada < CC_MINIMO_PUBLICACION}
                    className={`flex-1 rounded-xl border-2 px-3 py-2.5 text-sm font-semibold disabled:opacity-40 ${
                      visibilidad === "publicada" ? "border-rojo bg-[#FBF0F1] text-rojo" : "border-linea text-tinta2"
                    }`}>
                    🏍️ Publicada — la ven todos
                  </button>
                  <button type="button" onClick={() => setVisibilidad("entrega")}
                    className={`flex-1 rounded-xl border-2 px-3 py-2.5 text-sm font-semibold ${
                      visibilidad === "entrega" ? "border-rojo bg-[#FBF0F1] text-rojo" : "border-linea text-tinta2"
                    }`}>
                    🙈 Oculta (moto de entrega)
                  </button>
                </div>
                <p className="text-xs text-gris font-normal mt-1.5">
                  La oculta no sale en los listados, aunque el matching sí la ve.
                  Es la opción para las motos de menos de 250cc — o para quien
                  prefiere no mostrar la suya.
                </p>
                {visibilidad === "entrega" && modeloSel && modeloSel.cilindrada >= CC_MINIMO_PUBLICACION && (
                  <p className="text-xs font-semibold text-ambar bg-[#FDF1E3] border border-[#EFD9BB] rounded-lg px-3 py-2 mt-1.5">
                    ⚠️ Tu {modeloSel.marca} {modeloSel.modelo} puede salir en la
                    vidriera. Aunque la vayas a entregar en parte de pago, elegí{" "}
                    <b>Publicada</b>: en una permuta todas las motos se entregan 😉
                    — y publicada la ven miles de interesados. Dejala Oculta solo
                    si preferís que nadie la vea.
                  </p>
                )}
              </div>
              <div className="text-sm font-semibold">
                Accesorios agregados
                <p className="text-xs text-gris font-normal mt-0.5 mb-2">
                  Tocá los que tenga tu moto — suman valor y atraen matches.
                </p>
                <div className="flex flex-wrap gap-2">
                  {ACCESORIOS_COMUNES.map((a) => {
                    const activo = accesoriosSel.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() =>
                          setAccesoriosSel(
                            activo
                              ? accesoriosSel.filter((x) => x !== a)
                              : [...accesoriosSel, a]
                          )
                        }
                        className={`rounded-full border-2 px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                          activo
                            ? "border-rojo bg-[#FBF0F1] text-rojo"
                            : "border-linea text-tinta2 hover:border-gris"
                        }`}
                      >
                        {activo ? "✓ " : "+ "}{a}
                      </button>
                    );
                  })}
                  {accesoriosSel
                    .filter((a) => !ACCESORIOS_COMUNES.includes(a))
                    .map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAccesoriosSel(accesoriosSel.filter((x) => x !== a))}
                        className="rounded-full border-2 border-rojo bg-[#FBF0F1] text-rojo px-3 py-1.5 text-[13px] font-semibold"
                      >
                        ✓ {a} ✕
                      </button>
                    ))}
                </div>
                <div className="flex gap-2 mt-2.5">
                  <input
                    value={otroAccesorio}
                    onChange={(e) => setOtroAccesorio(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const v = otroAccesorio.trim();
                        if (v && !accesoriosSel.includes(v)) {
                          setAccesoriosSel([...accesoriosSel, v]);
                          setOtroAccesorio("");
                        }
                      }
                    }}
                    placeholder="Otro accesorio… (ej.: slider, pata más ancha)"
                    className="flex-1 border-2 border-linea rounded-xl px-3.5 py-2 text-sm font-normal outline-none focus:border-rojo"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const v = otroAccesorio.trim();
                      if (v && !accesoriosSel.includes(v)) {
                        setAccesoriosSel([...accesoriosSel, v]);
                        setOtroAccesorio("");
                      }
                    }}
                    className="border-2 border-linea rounded-xl px-4 text-sm font-semibold hover:border-rojo"
                  >
                    +
                  </button>
                </div>
              </div>
              {motoEditando && fotosExistentes.length > 0 && (
                <div className="text-sm font-semibold">
                  Fotos actuales — la primera es la <b className="text-rojo">portada</b>; tocá ★ para cambiarla, ✕ para sacar una
                  <div className="flex flex-wrap gap-2.5 mt-2">
                    {fotosExistentes.map((u, i) => (
                      <div key={u} className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u} alt="" className={`h-16 w-24 object-cover rounded-lg ${i === 0 ? "border-2 border-rojo" : "border border-linea"}`} />
                        {i === 0 ? (
                          <span className="absolute bottom-0 left-0 right-0 bg-rojo/90 text-white text-[9px] font-bold text-center rounded-b-md py-[1px]">
                            PORTADA
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setFotosExistentes([u, ...fotosExistentes.filter((x) => x !== u)])}
                            className="absolute bottom-0 left-0 right-0 bg-black/65 text-white text-[9px] font-bold text-center rounded-b-md py-[1px]"
                          >
                            ★ Hacer portada
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setFotosExistentes(fotosExistentes.filter((x) => x !== u))}
                          className="absolute -top-1.5 -right-1.5 bg-rojo text-white rounded-full w-5 h-5 text-[11px] font-bold leading-none shadow"
                          aria-label="Sacar esta foto"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gris font-normal mt-1.5">
                    Los cambios se aplican recién cuando tocás «Guardar cambios».
                  </p>
                </div>
              )}
              <div className="text-[12px] bg-hueso border border-linea rounded-xl px-3.5 py-2.5 text-tinta2 leading-relaxed">
                📸 <b>Para que tu moto se luzca:</b> sacá las fotos{" "}
                <b>apaisadas</b> (con el celular acostado), de día y con fondo
                despejado. La primera que elijas es la <b>portada</b> de la
                vidriera: ideal la moto entera, de ¾ de frente. Y si la patente
                se llega a leer, tapala o cambiá el ángulo — en la web nunca la
                mostramos.
              </div>
              <label className="text-sm font-semibold">
                {motoEditando
                  ? `Agregar fotos nuevas (quedan ${Math.max(0, 6 - fotosExistentes.length)} lugares)`
                  : "Fotos (hasta 6 — se comprimen solas)"}
                <input type="file" accept="image/*" multiple
                  onChange={(e) => { const fs = Array.from(e.target.files || []); setArchivos(fs); setConfirmarSinFotos(false); revisarOrientacion(fs); }}
                  className="mt-1 w-full text-sm font-normal file:mr-3 file:rounded-lg file:border-0 file:bg-asfalto file:text-white file:px-4 file:py-2 file:font-semibold" />
                {archivos.length > 0 && (
                  <span className="text-xs text-verde-ok font-normal">{archivos.length} foto(s) lista(s) para subir</span>
                )}
                {archivos.length > 1 && (
                  <span className="block mt-2">
                    <span className="block text-xs font-normal text-gris mb-1">
                      La primera es la portada — tocá ★ para elegir otra:
                    </span>
                    <span className="flex gap-2 flex-wrap">
                      {archivos.map((f, i) => (
                        <span key={`${f.name}-${i}`} className="relative inline-block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={URL.createObjectURL(f)}
                            alt=""
                            onLoad={(e) => URL.revokeObjectURL(e.currentTarget.src)}
                            className={`h-16 w-24 object-cover rounded-lg ${
                              i === 0 ? "border-2 border-rojo" : "border border-linea"
                            }`}
                          />
                          {i === 0 ? (
                            <span className="absolute top-0.5 left-0.5 text-[9px] font-bold bg-rojo text-white rounded px-1">
                              PORTADA
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setArchivos([f, ...archivos.filter((_, j) => j !== i)])}
                              title="Hacer portada"
                              className="absolute top-0.5 left-0.5 text-[11px] font-bold bg-white/90 border border-linea rounded px-1 hover:border-rojo"
                            >
                              ★
                            </button>
                          )}
                        </span>
                      ))}
                    </span>
                  </span>
                )}
                {hayVerticales && (
                  <span className="block text-xs text-ambar font-semibold mt-1">
                    📐 Elegiste fotos verticales: en las tarjetas se recortan.
                    Si podés, sacalas de nuevo con el celular acostado.
                  </span>
                )}
              </label>
              {confirmarSinFotos && (
                <div className="text-sm bg-[#FDF1E3] border border-[#EFD9BB] rounded-xl px-4 py-3 text-tinta2">
                  📷 <b>Para publicar en la vidriera hace falta al menos una
                  foto</b> — una con el celular alcanza, y las motos con fotos
                  consiguen muchos más matches. Elegí fotos acá arriba. ¿Todavía
                  no podés sacarle una? Poné la visibilidad en <b>Moto de
                  entrega</b> y pasala a publicada cuando tengas la foto.
                </div>
              )}
              <div className="flex gap-3">
                {motoEditando && (
                  <button type="button" onClick={limpiarFormulario}
                    className="flex-1 border-2 border-linea rounded-xl py-3 text-sm font-semibold text-tinta2 hover:border-gris">
                    Cancelar
                  </button>
                )}
                <button disabled={guardandoMoto}
                  className="flex-[2] bg-rojo hover:bg-rojo-oscuro text-white font-titulos font-extrabold rounded-xl py-3 disabled:opacity-60">
                  {guardandoMoto ? "Guardando…" : motoEditando ? "Guardar cambios" : "Cargar mi moto →"}
                </button>
              </div>
            </form>
          </section>

          {/* ---------- QUÉ BUSCO ---------- */}
          <section id="que-busco" className="min-w-0 bg-white border border-linea rounded-2xl shadow-sm p-6 scroll-mt-24">
            <h2 className="font-titulos font-extrabold text-xl mb-1">🎯 Qué busco</h2>
            <p className="text-sm text-gris mb-5">
              Podés buscar cualquier cilindrada: publicás +250, pedís lo que quieras.
            </p>
            <div className="flex flex-col gap-4">
              <div>
                <label className="text-sm font-semibold">Modelos que me interesan</label>
                {buscados.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2 mb-2">
                    {buscados.map((m) => (
                      <span key={m.id} className="inline-flex items-center gap-1.5 bg-hueso border border-linea rounded-full px-3 py-1 text-[13px] font-semibold">
                        {m.marca} {m.modelo}
                        <button onClick={() => setBuscados(buscados.filter((x) => x.id !== m.id))} className="text-rojo font-bold">✕</button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-1">
                  <SelectorModelo catalogo={catalogo} reiniciarAlElegir
                    onElegir={(m) => { if (!buscados.find((x) => x.id === m.id)) setBuscados([...buscados, m]); }} />
                  {catalogo.length > 0 && <NotaFaltaModelo total={catalogo.length} onPedir={pedirModelo} />}
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold">También acepto (texto libre, opcional)</label>
                {aceptos.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2 mb-2">
                    {aceptos.map((a, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 bg-hueso border border-linea rounded-full px-3 py-1 text-[13px] font-semibold">
                        🛵 {a}
                        <button onClick={() => setAceptos(aceptos.filter((_, j) => j !== i))} className="text-rojo font-bold">✕</button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 mt-1">
                  <input value={nuevoAcepto} onChange={(e) => setNuevoAcepto(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault();
                      if (nuevoAcepto.trim()) { setAceptos([...aceptos, nuevoAcepto.trim()]); setNuevoAcepto(""); } } }}
                    placeholder="Ej.: NMAX 155 0km, efectivo…"
                    className="flex-1 border-2 border-linea rounded-xl px-3.5 py-2.5 outline-none focus:border-rojo text-sm" />
                  <button type="button"
                    onClick={() => { if (nuevoAcepto.trim()) { setAceptos([...aceptos, nuevoAcepto.trim()]); setNuevoAcepto(""); } }}
                    className="border-2 border-linea rounded-xl px-4 text-sm font-semibold hover:border-rojo">
                    +
                  </button>
                </div>
              </div>
              <label className="text-sm font-semibold">
                Moto que ofrezco a cambio
                <select value={motoOfrecida} onChange={(e) => setMotoOfrecida(e.target.value)}
                  className="mt-1 w-full border-2 border-linea rounded-xl px-3.5 py-2.5 font-normal bg-white outline-none focus:border-rojo">
                  <option value="">— Elegir una de mis motos —</option>
                  {motos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {nombreModelo(m.modelo_id)} · {m.anio}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-semibold">
                  Dif. máx. a pagar (USD)
                  <input type="number" min={0} value={difMax} onChange={(e) => setDifMax(e.target.value)}
                    className="mt-1 w-full border-2 border-linea rounded-xl px-3.5 py-2.5 font-normal outline-none focus:border-rojo" />
                </label>
                <label className="text-sm font-semibold">
                  Dif. mín. a recibir (USD)
                  <input type="number" min={0} value={difMin} onChange={(e) => setDifMin(e.target.value)}
                    className="mt-1 w-full border-2 border-linea rounded-xl px-3.5 py-2.5 font-normal outline-none focus:border-rojo" />
                </label>
              </div>
              <label className="text-sm font-semibold">
                Alcance
                <select value={alcance} onChange={(e) => setAlcance(e.target.value as "pais" | "provincia")}
                  className="mt-1 w-full border-2 border-linea rounded-xl px-3.5 py-2.5 font-normal bg-white outline-none focus:border-rojo">
                  <option value="pais">Todo el país</option>
                  <option value="provincia">Solo mi provincia</option>
                </select>
              </label>
              <button onClick={guardarBusqueda} disabled={guardandoBusqueda}
                className="bg-asfalto text-white font-titulos font-extrabold rounded-xl py-3 disabled:opacity-60 hover:opacity-90">
                {guardandoBusqueda ? "Guardando…" : "Guardar mi búsqueda"}
              </button>
            </div>
          </section>
        </div>

        {tipoPerfil !== "concesionario" && (
          <div className="mt-10 bg-asfalto text-white rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="font-titulos font-extrabold text-lg">🏪 ¿Tenés un local de motos?</p>
              <p className="text-sm text-[#C9C9D9] mt-0.5">
                Insignia de confianza, todo tu stock en el matching y estadísticas por moto.
                Bonificado durante la beta.
              </p>
            </div>
            <Link
              href="/panel"
              className="bg-rojo hover:bg-rojo-oscuro text-white font-titulos font-extrabold rounded-xl px-6 py-3"
            >
              Conocé el panel de concesionarios →
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
