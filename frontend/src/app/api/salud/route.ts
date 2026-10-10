const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

/** Estado del compilador para `fastfetch` en la terminal del IDE. */
export async function GET() {
  try {
    const respuesta = await fetch(`${BACKEND_URL}/api/salud`, { signal: AbortSignal.timeout(3_000), cache: "no-store" });
    return Response.json({ estado: respuesta.ok ? "ok" : "caido" }, { status: respuesta.ok ? 200 : 502 });
  } catch {
    return Response.json({ estado: "caido" }, { status: 502 });
  }
}
