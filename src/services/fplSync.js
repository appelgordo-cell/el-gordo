export const FPL_LEAGUE_ID = 122671;

export async function syncLigaFpl(supabase, leagueId = FPL_LEAGUE_ID) {
  const { data, error } = await supabase.functions.invoke("bright-endpoint", {
    body: { leagueId: Number(leagueId) },
  });

  if (error) throw error;
  if (data && data.ok === false) throw new Error(data.error || "Error al sincronizar");

  return data?.count ?? 0;
}
