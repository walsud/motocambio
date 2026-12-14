// Nombre apto para mostrar en público. Si la persona puso su mail
// como nombre al registrarse (pasa seguido), mostramos solo lo de
// antes de la arroba para no exponer su dirección a todo el mundo.
export function nombrePublico(nombre: string | null | undefined): string {
  const n = (nombre || "").trim();
  if (!n) return "Usuario";
  if (n.includes("@")) return n.split("@")[0];
  return n;
}
