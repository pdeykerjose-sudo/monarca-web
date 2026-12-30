// Pedidos de coins. La clave va en Netlify como variable WEBSHOP_CLAVE, nunca en este archivo.
import { getDeployStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";

export const config = { path: ["/api/pedidos", "/api/entregado", "/api/prueba"] };

const responder = (datos, status = 200) =>
  Response.json(datos, { status, headers: { "Cache-Control": "no-store" } });

export default async (req) => {
  // Esta compilacion es exclusivamente de prueba: requiere habilitacion explicita.
  if (process.env.WEBSHOP_PRUEBA !== "1") return responder({ error: "prueba desactivada" }, 404);
  const clave = process.env.WEBSHOP_CLAVE;
  if (!clave || clave.length < 24 || req.headers.get("authorization") !== `Bearer ${clave}`)
    return responder({ error: "no autorizado" }, 401);

  const tienda = getDeployStore({ name: "pedidos-prueba", consistency: "strong" });
  const ruta = new URL(req.url).pathname;

  // El juego pide el siguiente pedido pendiente
  if (ruta === "/api/pedidos" && req.method === "GET") {
    const { blobs } = await tienda.list({ prefix: "pendiente/" });
    if (!blobs.length) return responder({});
    const primero = blobs.map((b) => b.key).sort()[0];
    return responder((await tienda.get(primero, { type: "json" })) ?? {});
  }

  if (req.method !== "POST") return responder({ error: "no existe" }, 404);
  const datos = await req.json().catch(() => null);
  if (!datos || typeof datos !== "object" || Array.isArray(datos))
    return responder({ error: "JSON invalido" }, 400);

  // El juego confirma que ya procesó el pedido
  if (ruta === "/api/entregado") {
    if (typeof datos.id !== "string" || !/^[\w-]{1,64}$/.test(datos.id) || !["entregado", "error", "uid_desconocido"].includes(datos.estado)) return responder({ error: "id invalido" }, 400);
    const pedido = await tienda.get(`pendiente/${datos.id}`, { type: "json" });
    if (pedido) {
      await tienda.setJSON(`cerrado/${datos.id}`, { ...pedido, estado: String(datos.estado) });
      await tienda.delete(`pendiente/${datos.id}`);
    }
    return responder({ ok: true });
  }

  // Pedido de prueba, sin cobro
  if (ruta === "/api/prueba") {
    if (typeof datos.uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(datos.uid) || ![100, 200, 400, 500, 600].includes(datos.coins))
      return responder({ error: "uid o coins invalidos" }, 400);
    const id = `prueba-${Date.now()}-${randomUUID()}`;
    await tienda.setJSON(`pendiente/${id}`, { id, uid: datos.uid, coins: datos.coins });
    return responder({ ok: true, id });
  }

  return responder({ error: "no existe" }, 404);
};
