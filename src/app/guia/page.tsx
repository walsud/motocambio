import type { Metadata } from "next";
import Link from "next/link";
import { Logo, Wordmark } from "@/components/Logo";

// Guía que se manda por mensaje directo a quien comenta PERMUTA en Instagram.
export const metadata: Metadata = {
  title: "Guía: cómo cambiar tu moto sin malvenderla — Motocambio",
  description:
    "4 pasos que casi nadie hace antes de cambiar la moto: valuala de verdad, fotos que vendan, decí qué buscás y cerrá seguro.",
  openGraph: {
    title: "Cambiá tu moto sin malvenderla: la guía de 4 pasos",
    description:
      "Valuala de verdad, fotos que vendan, decí qué buscás y cerrá seguro. Gratis, de Motocambio.",
    url: "https://motocambio.com.ar/guia",
  },
};

const ICONOS = {
  precio: (
    <path d="M12 3v18M16.5 7.5c0-1.9-2-3-4.5-3s-4.5 1.1-4.5 3 2 2.7 4.5 3.2 4.5 1.3 4.5 3.3-2 3.2-4.5 3.2-4.5-1.2-4.5-3.2" />
  ),
  camara: (
    <>
      <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </>
  ),
  busqueda: (
    <>
      <path d="M4 9h13l-3-3M20 15H7l3 3" />
    </>
  ),
  escudo: (
    <>
      <path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
};

const PASOS: {
  icono: keyof typeof ICONOS;
  titulo: string;
  texto: string;
  tip: string;
}[] = [
  {
    icono: "precio",
    titulo: "Valuala de verdad",
    texto:
      "Buscá motos iguales a la tuya (mismo modelo, año y kilómetros parecidos) y mirá en qué rango de precios están. Después restale lo que le falte: un service atrasado, cubiertas gastadas, algún detalle. Un precio realista atrae cambios; uno inflado los espanta.",
    tip: "Si la querés vender de contado, sumá el precio de mercado y lo que te da una concesionaria, y dividilo por 2. Ese es un buen precio de Oportunidad.",
  },
  {
    icono: "camara",
    titulo: "Fotos que vendan",
    texto:
      "De día, con buena luz y sin un fondo desordenado. Sacá los dos costados completos, el frente, la parte de atrás, el motor y el tablero con los kilómetros. En la descripción contá los accesorios y cuándo le hiciste el último service.",
    tip: "Si no querés que se vea la patente, tapala antes de subir las fotos.",
  },
  {
    icono: "busqueda",
    titulo: "Decí qué buscás",
    texto:
      "No hace falta vender primero para empezar a buscar. Cargá la moto que querés y cuánta diferencia podés poner o recibir. Motocambio cruza lo que tenés con lo que buscan los demás, incluso en cambios de a tres.",
    tip: "Mientras más abierta sea tu búsqueda (varios modelos o un rango de años), más cruces aparecen.",
  },
  {
    icono: "escudo",
    titulo: "Cerrá seguro",
    texto:
      "Mirá la moto en persona, de día y en un lugar seguro. Revisá los papeles, pedí el informe de dominio y hacé la verificación policial. Las transferencias, el mismo día y en el mismo registro. Y nunca señes una moto sin haberla visto.",
    tip: "Usá el chat de Motocambio para coordinar: tu celular no se publica y vos elegís a quién se lo pasás.",
  },
];

function Icono({ nombre }: { nombre: keyof typeof ICONOS }) {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONOS[nombre]}
    </svg>
  );
}

export default function Guia() {
  return (
    <main className="min-h-screen bg-hueso px-5 py-10">
      <div className="max-w-2xl mx-auto">
        <Link href="/" className="flex items-center gap-3 mb-8">
          <Logo tamano={36} />
          <Wordmark />
        </Link>

        <header className="mb-8">
          <span className="inline-block bg-rojo text-white font-titulos font-extrabold text-xs uppercase tracking-wider rounded-md px-2.5 py-1">
            Guía gratis
          </span>
          <h1 className="font-titulos font-black text-4xl sm:text-5xl text-asfalto tracking-tight leading-[1.05] mt-4">
            Cambiá tu moto <span className="text-rojo">sin malvenderla.</span>
          </h1>
          <p className="text-lg text-tinta2 mt-4 leading-relaxed">
            4 pasos que casi nadie hace antes de cambiar la moto. Te llevan
            diez minutos y te pueden ahorrar mucha plata.
          </p>
        </header>

        <ol className="space-y-4">
          {PASOS.map((p, i) => (
            <li
              key={p.titulo}
              className="bg-white border border-linea rounded-2xl shadow-sm p-6"
            >
              <div className="flex items-center gap-3">
                <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-rojo text-white font-titulos font-black text-xl shrink-0">
                  {i + 1}
                </span>
                <h2 className="font-titulos font-extrabold text-xl text-asfalto flex-1">
                  {p.titulo}
                </h2>
                <span className="text-rojo">
                  <Icono nombre={p.icono} />
                </span>
              </div>
              <p className="text-[15px] leading-relaxed text-tinta2 mt-3">
                {p.texto}
              </p>
              <p className="text-sm leading-relaxed text-asfalto bg-hueso border border-linea rounded-xl px-4 py-3 mt-4">
                <b>Tip:</b> {p.tip}
              </p>
            </li>
          ))}
        </ol>

        <section className="bg-asfalto text-white rounded-2xl p-7 mt-8">
          <h2 className="font-titulos font-black text-2xl tracking-tight">
            ¿Listo para <span className="text-[#FF4D61]">cambiarla?</span>
          </h2>
          <p className="text-[15px] leading-relaxed text-[#C9C9D6] mt-3">
            Publicá tu moto gratis, contanos qué buscás y te avisamos cuando
            aparezca el cambio. Tu celular nunca se publica: todo pasa por el
            chat.
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link
              href="/registro"
              className="bg-rojo hover:bg-rojo-oscuro text-white font-titulos font-extrabold rounded-xl px-6 py-3"
            >
              Publicá tu moto gratis
            </Link>
            <Link
              href="/explorar"
              className="border border-white/30 hover:border-white text-white font-titulos font-extrabold rounded-xl px-6 py-3"
            >
              Ver las motos publicadas
            </Link>
          </div>
          <p className="text-sm text-[#C9C9D6] mt-4">
            ¿Ya tenés cuenta?{" "}
            <Link href="/garage" className="text-white underline">
              Entrá a tu garage
            </Link>
          </p>
        </section>

        <p className="text-xs text-gris mt-8 leading-relaxed">
          Esta guía es orientativa. La operación se acuerda entre las partes:
          mirá los{" "}
          <Link href="/terminos" className="underline">
            términos y condiciones
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
