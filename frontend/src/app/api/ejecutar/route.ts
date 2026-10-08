const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

export async function POST(request: Request) {
  try {
    const respuesta = await fetch(`${BACKEND_URL}/api/ejecutar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: await request.text(),
      signal: AbortSignal.timeout(10_000),
    });
    return new Response(respuesta.body, {
      status: respuesta.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return Response.json({ mensaje: "No se pudo conectar con el compilador" }, { status: 502 });
  }
}
