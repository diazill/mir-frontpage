import { clearSession, customerApi, getSessionToken, setDisplayName, type CustomerAccount } from "@/lib/customer";

// The signed-in customer's display name for the header menu. Only needed when
// the name cookie is missing (sessions started before it existed, or after it
// expired); the response also sets that cookie again.
export async function GET() {
  const token = await getSessionToken();
  if (!token) return Response.json({ error: "Belum masuk." }, { status: 401 });

  const result = await customerApi<CustomerAccount>("/me", { token });
  if (!result.ok) {
    if (result.error.status === 401) {
      await clearSession();
      return Response.json({ error: "Belum masuk." }, { status: 401 });
    }
    return Response.json({ error: result.error.message }, { status: 502 });
  }

  await setDisplayName(result.data.name);
  return Response.json({ name: result.data.name });
}
