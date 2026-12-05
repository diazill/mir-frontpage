import { clearSession, customerApi, getSessionToken } from "@/lib/customer";

// The signed-in customer's cart, stored in their account. The browser talks to
// this route; the token stays in the httpOnly cookie and is added here.

type ApiCart = { items: { product: { id: number }; quantity: number }[] };

/** { "33": 2 } from the API's item list. */
function toCart(data: ApiCart) {
  const cart: Record<string, number> = {};
  for (const item of data.items ?? []) cart[String(item.product.id)] = item.quantity;
  return cart;
}

async function unauthorized() {
  await clearSession();
  return Response.json({ error: "Belum masuk." }, { status: 401 });
}

export async function GET() {
  const token = await getSessionToken();
  if (!token) return Response.json({ error: "Belum masuk." }, { status: 401 });
  const result = await customerApi<ApiCart>("/cart", { token });
  if (!result.ok) return result.error.status === 401 ? unauthorized() : Response.json({ error: result.error.message }, { status: 502 });
  return Response.json({ cart: toCart(result.data) });
}

export async function PUT(request: Request) {
  const token = await getSessionToken();
  if (!token) return Response.json({ error: "Belum masuk." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { cart?: Record<string, unknown> } | null;
  const entries = Object.entries(body?.cart ?? {});
  if (entries.length > 100) return Response.json({ error: "Terlalu banyak produk." }, { status: 400 });

  const items = entries.flatMap(([id, quantity]) =>
    /^\d+$/.test(id) && typeof quantity === "number" && Number.isInteger(quantity) && quantity >= 1 && quantity <= 99
      ? [{ product_id: Number(id), quantity }]
      : [],
  );

  const result = await customerApi<ApiCart>("/cart", { method: "PUT", body: { items }, token });
  if (!result.ok) return result.error.status === 401 ? unauthorized() : Response.json({ error: result.error.message }, { status: 502 });
  return Response.json({ cart: toCart(result.data) });
}
