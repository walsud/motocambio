"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { Logo, Wordmark } from "@/components/Logo";
import { HeaderApp } from "@/components/HeaderApp";
import { RescateCodigo } from "@/components/RescateCodigo";
import { SeBuscan } from "@/components/SeBuscan";
import { BannerPublicitario } from "@/components/BannerPublicitario";
import { ExplorarPorEstilo } from "@/components/ExplorarPorEstilo";
import { FotoMini } from "@/components/FotoMini";

interface MotoPublica {
  id: string;
  marca: string;
  modelo: string;
  anio: number;
  km: number;
  precio_usd: number | null;
  fotos: string[];
  provincia: string | null;
  dueno_tipo: string;
}

interface Oportunidad {
  id: string;
  marca: string;
  modelo: string;
  anio: number;
  precio_contado: number;
  ref_min: number | null;
  vence_el: string;
}

const PASOS = [
  {
    n: "1",
    t: "Cargá tu moto",
    d: "Marca, modelo, año, kilómetros, fotos y el valor que pretendés. El dominio queda privado: nunca se muestra.",
  },
  {
    n: "2",
    t: "Contá qué buscás",
    d: "Uno o varios modelos del catálogo. Y la diferencia que estás dispuesto a pagar o querés recibir.",
  },
  {
    n: "3",
    t: "Recibí el match",
    d: "Cuando tu oferta y tu búsqueda cruzan con las de otro usuario, te avisamos al instante por mail y en tu garage.",
  },
  {
    n: "4",
    t: "Verificación y transferencia",
    d: "Coordinás todo por el chat interno. La verificación de papeles y las dos transferencias corren por cuenta de ambas partes: te sugerimos los pasos seguros (informe de dominio, las dos el mismo día en el mismo registro), pero la operación es entre ustedes.",
  },
];

const FAQS: [string, string][] = [
  [
    "¿Qué es un match?",
    "Cuando la moto que ofrecés coincide con la que otro usuario busca, y la que él ofrece coincide con la que vos buscás, se produce el match: les avisamos a los dos y se abre un chat para coordinar el cambio. Nadie ve tus datos de contacto hasta que vos quieras.",
  ],
  [
    "¿Cuánto cuesta usar Motocambio?",
    "Publicar tu moto, definir tu búsqueda y matchear es gratis, siempre. Más adelante vamos a cobrar por servicios opcionales (verificación mecánica, informe de dominio, gestoría de transferencia) y por las cuentas de concesionarios.",
  ],
  [
    "¿Y si las motos no valen lo mismo?",
    "Casi ningún cambio es mano a mano: la diferencia se arregla en plata. Cuando cargás tu búsqueda indicás cuánta diferencia estás dispuesto a pagar o querés recibir, y eso queda a la vista en cada match para negociar por el chat.",
  ],
  [
    "¿Cómo sé que la otra moto no tiene deudas o prendas?",
    "Pedí el informe de dominio (DNRPA) antes de encontrarte con nadie: se saca online con la patente y muestra titularidad, prendas, embargos y deudas. Por el momento, la verificación de los papeles y del estado de la moto corre por cuenta y responsabilidad de ambas partes: Motocambio te sugiere los pasos seguros, pero no es parte de la operación. Más adelante vamos a ofrecer la verificación integrada como servicio opcional.",
  ],
  [
    "¿Qué es un match en cadena?",
    "A veces el cambio no cierra entre dos, pero sí entre tres: vos querés la moto de B, B quiere la de C, y C quiere la tuya. Motocambio detecta estos círculos automáticamente: cuando se arma uno, les avisamos a los tres por mail, lo ven en su garage y se abre un chat de a tres para coordinar el cambio. Para concretarlo tienen que confirmar los tres.",
  ],
  [
    "¿Cómo se hace la transferencia de las dos motos?",
    "Cada permuta son dos transferencias ante el Registro (formulario 08, verificación policial). Por el momento las gestionan las partes por su cuenta y bajo su exclusiva responsabilidad. Nuestra sugerencia: hacé las dos transferencias el mismo día y en el mismo registro seccional. Motocambio no interviene en la operación ni se hace responsable por ella. La gestoría integrada va a llegar más adelante como servicio opcional.",
  ],
  [
    "¿Puedo cambiar mi moto con un concesionario?",
    "Sí. Los concesionarios adheridos pueden tomar tu usada y entregarte una moto de su stock, con recibo y garantía. Aparecen identificados con la insignia de Concesionario, que solo se otorga con CUIT verificado.",
  ],
  [
    "¿Qué motos se pueden publicar?",
    "Se publican motos de 250 cc en adelante, de cualquier marca y en todo el país (desde noviembre de 2026 bajamos el piso de 300 a 250, por pedido de la comunidad). Pero a cambio podés pedir o aceptar lo que quieras: un scooter 0 km, una moto de menor cilindrada más diferencia a tu favor, o directamente efectivo. La moto tiene que estar a tu nombre o tener el 08 firmado por el titular.",
  ],
  [
    "Tengo una moto de menos de 250 cc y quiero una más grande, ¿puedo?",
    "Sí, con la moto de entrega: cargás tu moto (de cualquier cilindrada) junto con la búsqueda de la que querés. Tu moto no aparece en los listados — la vidriera es solo +250 cc — pero el motor de matching sí la ve: si el dueño de la moto que buscás acepta la tuya como parte de pago, se produce el match igual.",
  ],
];

export default function Inicio() {
  const supabase = crearClienteNavegador();
  const [logueado, setLogueado] = useState(false);
  const [motos, setMotos] = useState<MotoPublica[]>([]);
  const [oportunidades, setOportunidades] = useState<Oportunidad[]>([]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setLogueado(!!user));
    supabase
      .from("motos_publicas")
      .select("id, marca, modelo, anio, km, precio_usd, fotos, provincia, dueno_tipo")
      .order("creado_el", { ascending: false })
      .limit(6)
      .then(({ data }) => setMotos((data as MotoPublica[]) || []));
    supabase
      .from("oportunidades_publicas")
      .select("id, marca, modelo, anio, precio_contado, ref_min, vence_el")
      .order("creada_el", { ascending: false })
      .limit(3)
      .then(({ data }) => setOportunidades((data as Oportunidad[]) || []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-hueso">
      <RescateCodigo />
      <HeaderApp logueado={logueado} activo="inicio" />

      {/* Banda de anuncio: baja del piso a 250cc (1/11/2026) */}
      <Link href={logueado ? "/garage" : "/registro"}
        className="block bg-rojo text-white text-center text-[13px] sm:text-sm font-semibold px-4 py-2.5 hover:bg-rojo-oscuro transition-colors">
        🏍️ <b className="font-titulos font-extrabold">Nuevo:</b> por pedido de la
        comunidad, ahora se publican motos <b className="font-titulos font-extrabold">desde 250cc</b>.
        ¿Tenés una? Subila gratis →
      </Link>

      {/* ---------- HÉROE ---------- */}
      <section className="relative text-white overflow-hidden bg-asfalto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero-salar-1280.jpg"
          srcSet="/hero-salar-768.jpg 768w, /hero-salar-1280.jpg 1280w, /hero-salar.jpg 1792w"
          sizes="100vw" fetchPriority="high" alt="" aria-hidden
          className="absolute inset-0 w-full h-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-b from-asfalto/80 via-asfalto/55 to-asfalto/85" />
        <div className="relative max-w-5xl mx-auto px-4 py-20 sm:py-28 text-center flex flex-col items-center gap-5">
          <p className="text-xs uppercase tracking-widest font-bold text-[#8A8A9E]">
            Permutas de motos +250 cc · Argentina
          </p>
          <h1 className="font-titulos font-black text-4xl sm:text-5xl leading-tight tracking-tight max-w-xl">
            Tu moto no se vende.
            <br />
            <span className="text-[#FF7A8E]">Cambiala.</span>
          </h1>
          <p className="text-[#C9C9D9] max-w-md">
            Publicá la moto que tenés, contá cuál buscás, y Motocambio cruza las
            dos puntas: cuando alguien quiere tu moto y ofrece la que vos querés,
            se produce el <b className="text-white">match</b>. Sin malvender, sin
            quedarte a pie.
          </p>
          <div className="flex gap-3 flex-wrap justify-center">
            {logueado ? (
              <Link href="/garage" className="bg-rojo hover:bg-rojo-oscuro text-white font-titulos font-extrabold rounded-xl px-7 py-3.5">
                Ir a mi garage →
              </Link>
            ) : (
              <>
                <Link href="/registro" className="bg-rojo hover:bg-rojo-oscuro text-white font-titulos font-extrabold rounded-xl px-7 py-3.5">
                  Crear cuenta gratis
                </Link>
                <Link href="/login" className="border border-white/40 text-white font-titulos font-extrabold rounded-xl px-7 py-3.5 hover:bg-white/10">
                  Ingresar
                </Link>
              </>
            )}
          </div>
          <Link href="/explorar" className="text-sm font-semibold text-[#C9C9D9] underline underline-offset-4 hover:text-white">
            👀 Chusmear las motos publicadas
          </Link>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4">
        {/* ---------- CÓMO FUNCIONA ---------- */}
        <section className="py-12">
          <h2 className="font-titulos font-black text-3xl tracking-tight text-center">
            ¿Cómo funciona?
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-8">
            {PASOS.map((p) => (
              <div key={p.n} className="bg-white border border-linea rounded-2xl p-5 shadow-sm">
                <span className="w-9 h-9 rounded-full bg-rojo text-white font-titulos font-black flex items-center justify-center">
                  {p.n}
                </span>
                <h3 className="font-titulos font-extrabold mt-3">{p.t}</h3>
                <p className="text-[13px] text-tinta2 mt-1.5 leading-relaxed">{p.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- POR QUÉ MOTOCAMBIO ---------- */}
        <section className="pb-12">
          <h2 className="font-titulos font-black text-3xl tracking-tight text-center">
            ¿Por qué Motocambio?
          </h2>
          <p className="text-gris text-sm text-center mt-1 mb-7">
            Lo que ninguna página de avisos hace por vos.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="bg-asfalto text-white rounded-2xl p-6">
              <p className="text-3xl">🎯</p>
              <h3 className="font-titulos font-extrabold text-lg mt-3">Matching automático</h3>
              <p className="text-sm text-[#C9C9D9] mt-2 leading-relaxed">
                No esperás a que aparezca un comprador: el sistema cruza lo que{" "}
                <b className="text-[#FF7A8E]">ofrecés</b> con lo que{" "}
                <b className="text-[#FF7A8E]">buscás</b>, al instante, con cada
                moto y cada búsqueda nueva que entra.
              </p>
            </div>
            <div className="bg-asfalto text-white rounded-2xl p-6 relative">
              <span className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-wide bg-verde-ok/20 text-verde-ok rounded-full px-2.5 py-1">
                Nuevo
              </span>
              <p className="text-3xl">🔁</p>
              <h3 className="font-titulos font-extrabold text-lg mt-3">Cambios en cadena</h3>
              <p className="text-sm text-[#C9C9D9] mt-2 leading-relaxed">
                Si el cambio no cierra entre dos, lo armamos{" "}
                <b className="text-[#FF7A8E]">entre tres</b>: vos querés la de B,
                B quiere la de C, C quiere la tuya. Cuando se arma el círculo,
                les avisamos a los tres y se abre un chat para coordinar.
              </p>
            </div>
            <div className="bg-asfalto text-white rounded-2xl p-6">
              <p className="text-3xl">🛡️</p>
              <h3 className="font-titulos font-extrabold text-lg mt-3">Confianza cuidada</h3>
              <p className="text-sm text-[#C9C9D9] mt-2 leading-relaxed">
                Mail confirmado para operar, tus datos de contacto{" "}
                <b className="text-[#FF7A8E]">nunca expuestos</b> hasta que haya
                match, la patente siempre privada, y concesionarios con{" "}
                <b className="text-[#FF7A8E]">CUIT verificado</b> uno por uno.
              </p>
            </div>
          </div>
        </section>

        {/* ---------- MOTOS RECIENTES ---------- */}
        {motos.length > 0 && (
          <section className="pb-12">
            <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
              <h2 className="font-titulos font-black text-2xl tracking-tight">
                🔥 Publicadas ahora mismo
              </h2>
              <Link href="/explorar" className="text-sm font-bold text-rojo hover:underline">
                Ver todas en Explorar →
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {motos.map((m) => (
                <Link key={m.id} href={`/moto/${m.id}`}
                  className="bg-white border border-linea rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-gris transition-all">
                  {m.fotos?.length ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <FotoMini src={m.fotos[0]} alt={`${m.marca} ${m.modelo}`} className="h-48 w-full object-cover" />
                  ) : (
                    <div className="h-48 flex items-center justify-center text-5xl bg-gradient-to-br from-asfalto to-[#3A1F2B]">🏍️</div>
                  )}
                  <div className="p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gris">
                      {m.marca}{m.dueno_tipo === "concesionario" ? " · 🏪 Concesionario" : ""}
                    </p>
                    <h3 className="font-titulos font-extrabold text-[16px] leading-tight mt-0.5">
                      {m.modelo} · {m.anio}
                    </h3>
                    <p className="text-xs text-gris mt-0.5">
                      {m.km.toLocaleString("es-AR")} km · {m.provincia}
                    </p>
                    {m.precio_usd && (
                      <p className="font-titulos font-black text-2xl text-rojo mt-1.5">
                        USD {Number(m.precio_usd).toLocaleString("es-AR")}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ---------- EXPLORÁ POR ESTILO ---------- */}
        <ExplorarPorEstilo />

        {/* ---------- SE BUSCAN ---------- */}
        <SeBuscan logueado={logueado} />

        {/* ---------- OPORTUNIDADES ---------- */}
        <section className="pb-12">
          <div className="bg-asfalto text-white rounded-2xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="max-w-lg">
                <h2 className="font-titulos font-black text-2xl tracking-tight">💰 Sector Oportunidades</h2>
                <p className="text-sm text-[#C9C9D9] mt-1.5 leading-relaxed">
                  Motos de contado, publicadas <b className="text-white">por debajo del
                  precio de referencia</b> de su modelo y año. Para el que quiere
                  vender ya — y para el que caza ofertas. Vencen a los 21 días:
                  si no está barata de verdad, no es oportunidad.
                </p>
              </div>
              <Link href="/oportunidades"
                className="bg-rojo hover:bg-rojo-oscuro font-titulos font-extrabold rounded-xl px-6 py-3">
                Ver oportunidades →
              </Link>
            </div>
            {oportunidades.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-3 mt-5">
                {oportunidades.map((o) => (
                  <Link key={o.id} href="/oportunidades"
                    className="bg-white/10 hover:bg-white/15 rounded-xl p-4 transition-colors">
                    <p className="font-titulos font-extrabold text-[14px]">
                      {o.marca} {o.modelo} · {o.anio}
                    </p>
                    {o.ref_min && Number(o.ref_min) > Number(o.precio_contado) && (
                      <p className="text-[12px] text-white/45 line-through mt-1">
                        USD {Number(o.ref_min).toLocaleString("es-AR")}
                      </p>
                    )}
                    <p className="font-titulos font-black text-xl text-[#FF7A8E]">
                      USD {Number(o.precio_contado).toLocaleString("es-AR")}
                    </p>
                    {o.ref_min && Number(o.ref_min) > Number(o.precio_contado) && (
                      <p className="text-[11px] text-[#7EE2A8] font-bold">
                        {Math.round((1 - Number(o.precio_contado) / Number(o.ref_min)) * 100)}% bajo la referencia
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ---------- BANNER CONCESIONARIOS (espacio propio de Motocambio) ---------- */}
        <section className="pb-12">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rojo to-rojo-oscuro text-white p-6 sm:p-9 shadow-[0_18px_40px_-12px_rgba(200,16,46,0.55)]">
            {/* aros decorativos de la marca */}
            <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 w-64 h-64 rounded-full border-[14px] border-white/10" />
            <span aria-hidden className="pointer-events-none absolute -right-4 -bottom-28 w-56 h-56 rounded-full border-[10px] border-white/[0.07]" />

            <div className="relative flex items-center justify-between gap-6 flex-wrap lg:flex-nowrap">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 bg-white text-rojo text-[11px] font-extrabold uppercase tracking-wider rounded-full px-3 py-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-rojo animate-pulse" />
                  Cupos de fundador abiertos
                </span>
                <h2 className="font-titulos font-black text-2xl sm:text-3xl tracking-tight leading-tight mt-3">
                  🏪 ¿Tenés concesionaria o agencia?
                </h2>
                <p className="text-sm sm:text-base text-white/85 mt-1.5 leading-relaxed">
                  Sumate como <b className="text-white">concesionario fundador</b> y mostrá tu stock
                  a moteros que ya están buscando cambiar.
                </p>
                <ul className="flex flex-wrap gap-2 mt-4">
                  {[
                    "🎁 Gratis durante la beta",
                    "🏷️ Insignia de Concesionario",
                    "📊 Panel de demanda del mercado",
                    "📦 Gestor de stock incluido",
                  ].map((b) => (
                    <li key={b} className="bg-white/12 border border-white/20 rounded-full px-3 py-1.5 text-[13px] font-semibold">
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/panel"
                className="group shrink-0 inline-flex items-center gap-2 bg-white text-rojo hover:bg-hueso font-titulos font-black text-base sm:text-lg rounded-xl px-7 py-4 shadow-lg transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Quiero ser fundador
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- PREGUNTAS FRECUENTES ---------- */}
        <section className="pb-12">
          <h2 className="font-titulos font-black text-3xl tracking-tight text-center">
            Preguntas frecuentes
          </h2>
          <p className="text-gris text-sm text-center mt-1 mb-7">
            Lo que todos preguntan antes de animarse al cambio.
          </p>
          <div className="flex flex-col gap-2.5 max-w-3xl mx-auto">
            {FAQS.map(([q, a]) => (
              <details key={q} className="group bg-white border border-linea rounded-xl shadow-sm overflow-hidden">
                <summary className="flex items-center gap-3 px-5 py-4 text-sm font-bold cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  {q}
                  <span className="ml-auto w-6 h-6 shrink-0 rounded-full bg-hueso text-rojo font-black flex items-center justify-center transition-transform group-open:rotate-45 group-open:bg-rojo group-open:text-white">
                    +
                  </span>
                </summary>
                <p className="px-5 pb-4 text-[13.5px] text-tinta2 leading-relaxed">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ---------- BANNER TU MARCA / PUBLICIDAD ---------- */}
        <section className="pb-12">
          <BannerPublicitario />
        </section>
      </main>

      {/* ---------- PIE ---------- */}
      <footer className="bg-asfalto text-white mt-4">
        <div className="max-w-5xl mx-auto px-4 py-10">
          <div className="flex items-start justify-between gap-8 flex-wrap">
            <div className="max-w-sm">
              <div className="flex items-center gap-2.5">
                <Logo tamano={32} />
                <Wordmark />
              </div>
              <p className="text-xs text-[#8A8A9E] mt-3 leading-relaxed">
                La primera plataforma argentina de permutas de motos +250cc.
                Beta cerrada · primavera 2026.
              </p>
            </div>
            <nav className="flex gap-10 flex-wrap text-sm">
              <div className="flex flex-col gap-2">
                <p className="font-bold text-[#8A8A9E] text-xs uppercase tracking-wide">Plataforma</p>
                <Link href="/explorar" className="text-[#C9C9D9] hover:text-white">Explorar motos</Link>
                <Link href="/oportunidades" className="text-[#C9C9D9] hover:text-white">Oportunidades</Link>
                <Link href="/panel" className="text-[#C9C9D9] hover:text-white">Concesionarios</Link>
              </div>
              <div className="flex flex-col gap-2">
                <p className="font-bold text-[#8A8A9E] text-xs uppercase tracking-wide">Ayuda</p>
                <Link href="/terminos" className="text-[#C9C9D9] hover:text-white">Términos y Condiciones</Link>
                <a href="mailto:contacto@motocambio.com.ar" className="text-[#C9C9D9] hover:text-white">
                  contacto@motocambio.com.ar
                </a>
              </div>
            </nav>
          </div>
          <p className="text-[11px] text-[#8A8A9E] leading-relaxed border-t border-white/10 mt-8 pt-5">
            ⚖️ Motocambio conecta las dos puntas del cambio. La verificación de
            papeles, el estado de las motos y las transferencias corren por cuenta
            y responsabilidad exclusiva de las partes. Sugerimos los pasos seguros
            en cada match, pero no somos parte de la operación.
          </p>
          <p className="text-[11px] text-[#8A8A9E] mt-2">
            © 2026 Motocambio · motocambio.com.ar · Hecho en Argentina 🇦🇷
          </p>
        </div>
      </footer>
    </div>
  );
}
