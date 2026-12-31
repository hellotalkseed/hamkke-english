// A fresh query per request preserves the caller's filters, ordering and role.
// A server-side cap can return fewer rows than requested even before the last page.
export async function readAllPages<T extends {
  data: unknown[] | null; count: number | null; error: unknown;
}>(page: (start: number, end: number) => PromiseLike<T>): Promise<T> {
  const rows: unknown[] = [];
  let total: number | null = null;
  const seen = new Set<string>();
  for (;;) {
    const response = await page(rows.length, rows.length + 499);
    if (response.error) return response;
    if (!response.data || response.count == null) throw new Error("Could not verify record count.");
    total ??= response.count;
    if (total !== response.count) throw new Error("Records changed while loading. Please refresh.");
    for (const row of response.data) {
      if (row && typeof row === "object" && "id" in row && typeof row.id === "string") {
        if (seen.has(row.id)) throw new Error("Duplicate page data. Please refresh.");
        seen.add(row.id);
      }
      rows.push(row);
    }
    if (rows.length === total) return { ...response, data: rows };
    if (!response.data.length || rows.length > total) throw new Error("Incomplete page data. Please refresh.");
  }
}
