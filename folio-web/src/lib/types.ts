export type Work = {
  _id: string; type: "book" | "story" | "poem"; title: string; author: string; year?: string; genre?: string;
  quote?: string; excerpt?: string; body?: string; coverUrl?: string; fileUrl?: string; color?: string; ink?: string;
  status: "pending" | "approved" | "rejected" | "hidden"; rejectionNote?: string; ratingAvg: number; ratingCount: number;
  submittedBy?: { _id?: string; name: string; email?: string } | string; createdAt?: string;
};
export type ReviewT = {
  _id: string; rating: number; text?: string; status?: string; createdAt?: string;
  user: { name: string; avatar?: string; email?: string }; work?: { _id: string; title: string; type: string };
};
// Shape the original landing-page UI expects
export type Book = {
  id: string; type: string; title: string; author: string; year: string; genre: string; color: string; ink: string;
  art: string; rating: string; count: string; quote: string; excerpt: string; coverUrl?: string;
};
const ART: Record<string, string> = { book: "garden", story: "bloom", poem: "wonder" };
export const toBook = (w: Work): Book => ({
  id: w._id, type: w.type, title: w.title, author: w.author, year: w.year ?? "", genre: w.genre ?? "",
  // works without a cover keep the original generated look and palette
  color: w.color ?? "#51634b", ink: w.ink ?? "#e2d2a3", art: ART[w.type] ?? "garden",
  rating: w.ratingCount ? w.ratingAvg.toFixed(1) : "New", count: String(w.ratingCount),
  quote: w.quote || w.excerpt?.slice(0, 120) || w.title,
  excerpt: w.excerpt || w.body?.slice(0, 900) || "", coverUrl: w.coverUrl,
});
