"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { HeaderApp } from "@/components/HeaderApp";
import { FotoMini } from "@/components/FotoMini";
import { VisorFotos } from "@/components/VisorFotos";
import { nombrePublico } from "@/lib/nombres";

// "En parte de pago": las motos chicas que acompañan una permuta.
// No son publicaciones — cada una pertenece a alguien que busca una
// moto más grande y la ofrece como parte de pago. La vidriera
// principal (+250) no se toca.
interface Entrega {
  id: string;
  marca: string;
  modelo: string;
  categoria: string | null;
  cilindrada: number;
  anio: number;
  km: number;
  fotos: string[];
  provincia: string | null;
  descripcion: string | null;
  dueno_nombre: string;
  busca: string;
}

export default function ParteDePago() {
  const supabase = crearClienteNavegador();
  const [lista, setLista] = useState<Entrega[]>([]);
  const [cargando, setCargando] = useState(true);
  const [logueado, setLogueado] = useState(false);
  const [nombre, setNombre] = useState<string | undefined>();
  const [visor, setVisor] = useState<{ fotos: string[]; inicial: number; alt: string } | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("entregas_publicas")
        .select("*")
        .order("creado_el", { ascending: false })
        .limit(60);
      setLista(
        ((data as Entrega[]) || []).map((e) => ({ ...e, dueno_nombre: nombrePublico(e.dueno_nombre) }))
      );
      setCargando(false);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setLogueado(true);
        const { data: perfil } = await supabase.from("perfiles").select("nombre").eq("id", user.id).single();
        if (perfil) setNombre(perfil.nombre);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-hueso">
      <HeaderApp activo="explorar" logueado={logueado} nombre={nombre} />
      <main className="max-w-6xl mx-auto px-4 py-8 pb-24">
        <Link href="/explorar" className="text-sm font-semibold text-gris hover:text-rojo">
          ← Volver a Explorar
        </Link>
        <h1 className="font-titulos font-black text-3xl tracking-tight mt-2">
          🔄 En parte de pago
        </h1>
        <p className="text-gris mt-1 mb-6 max-w-2xl">
          Estas motos no están publicadas: sus dueños las ofrecen como parte de
          pago buscando una más grande. ¿Tenés una de las que buscan? Sumá la
          suya a tu búsqueda y el matching hace el resto.
        </p>

        {cargando ? (
          <p className="text-sm text-gris">Cargando…</p>
        ) : lista.length === 0 ? (
          <div className="text-sm text-gris bg-white border border-linea rounded-xl p-6">
            Por ahora no hay motos ofrecidas en parte de pago. Aparecen acá
            cuando su dueño elige mostrarlas desde su garage.
          </div>
        ) : (
          <>
            <p className="text-xs text-gris mb-3">
              {lista.length} moto{lista.length !== 1 ? "s" : ""} ofrecida{lista.length !== 1 ? "s" : ""} en parte de pago
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map((e) => (
                <div key={e.id} className="bg-white border border-linea rounded-2xl overflow-hidden shadow-sm flex flex-col">
                  <div className="relative">
                    {e.fotos?.length ? (
                      <FotoMini
                        src={e.fotos[0]}
                        alt={`${e.marca} ${e.modelo}`}
                        onClick={() => setVisor({ fotos: e.fotos, inicial: 0, alt: `${e.marca} ${e.modelo}` })}
                        className="h-40 w-full object-cover cursor-zoom-in"
                        title="Tocá para agrandar"
                      />
                    ) : (
                      <div className="h-40 flex items-center justify-center text-5xl bg-gradient-to-br from-asfalto to-[#3A1F2B]">🏍️</div>
                    )}
                    <span className="absolute top-2 left-2 text-[10px] font-bold rounded-full px-2 py-0.5 bg-asfalto/85 text-white">
                      🔄 Parte de pago
                    </span>
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <h3 className="font-titulos font-extrabold text-[15px]">
                      {e.marca} {e.modelo} · {e.anio}
                    </h3>
                    <p className="text-xs text-gris mt-0.5">
                      {Number(e.km).toLocaleString("es-AR")} km · {e.provincia || "—"}
                      {e.categoria ? ` · ${e.categoria} ${e.cilindrada}cc` : ""}
                    </p>
                    {e.descripcion && (
                      <p className="text-xs text-tinta2 mt-2 leading-relaxed line-clamp-2">{e.descripcion}</p>
                    )}
                    <p className="text-[12px] text-tinta2 mt-2.5 bg-hueso rounded-lg px-2.5 py-2 leading-relaxed">
                      <b>{e.dueno_nombre}</b> la ofrece como parte de pago —
                      busca: <b>{e.busca}</b>
                    </p>
                    <div className="mt-auto pt-3">
                      {logueado ? (
                        <Link
                          href="/garage#que-busco"
                          className="block text-center w-full bg-rojo hover:bg-rojo-oscuro text-white font-titulos font-extrabold rounded-xl py-2.5 text-sm"
                        >
                          ¿Tenés lo que busca? Sumá su moto →
                        </Link>
                      ) : (
                        <Link
                          href="/registro"
                          className="block text-center w-full bg-rojo hover:bg-rojo-oscuro text-white font-titulos font-extrabold rounded-xl py-2.5 text-sm"
                        >
                          Registrate para cambiar →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
      {visor && (
        <VisorFotos fotos={visor.fotos} inicial={visor.inicial} alt={visor.alt} onCerrar={() => setVisor(null)} />
      )}
    </div>
  );
}
