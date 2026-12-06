/**
 * Keputusan deduplikasi klaim setelah create (pola create-lalu-cek).
 * Klaim tertua dipertahankan; create yang kalah balapan menghapus dirinya sendiri.
 */
export function duplicateClaimToRemove(activeIds: string[], createdId: string): string | null {
  if (activeIds.length <= 1) return null;
  return activeIds[0] === createdId ? null : createdId;
}
