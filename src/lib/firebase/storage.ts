/**
 * Image Upload Helper using Vercel Blob (/api/upload)
 * Returns the public Blob URL so it can be stored directly in Firestore documents.
 */
export async function uploadProductImage(
  productId: string,
  file: File
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", `products/${productId}`);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Image upload failed");
  }

  return data.url as string;
}
