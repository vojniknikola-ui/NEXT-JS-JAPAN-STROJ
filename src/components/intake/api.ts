export class RequestError extends Error {
  constructor(message: string, readonly status: number, readonly fieldErrors: Record<string, string[] | undefined> = {}) { super(message); }
}

export async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try { response = await fetch(`/api/admin/intake${path}`, { cache: 'no-store', ...init }); }
  catch { throw new RequestError('Nema veze sa serverom. Pokušajte ponovo.', 0); }
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data as T;
  throw new RequestError(response.status === 401 ? 'Prijava je istekla. Osvježite stranicu i prijavite se ponovo.'
    : response.status === 413 ? 'Slike su prevelike. Pošaljite ih jednu po jednu.' : data.error || 'Radnja nije uspjela. Pokušajte ponovo.', response.status, data.fieldErrors);
}
export const json = (method: string, body: unknown): RequestInit => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
export const messageOf = (error: unknown) => error instanceof Error ? error.message : 'Radnja nije uspjela. Pokušajte ponovo.';

// All files of one request together. Vercel accepts up to 4.5 MB.
const BUDGET = 4_000_000;
const steps = [[2400, 0.88], [2200, 0.8], [1800, 0.76], [1400, 0.7], [1100, 0.62]] as const;

// Phone photos have 5 to 12 MB. This keeps the print readable and drops the location stored in the photo.
async function shrink(file: File, limit: number) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error(`Slika „${file.name}“ se ne može otvoriti. Koristite JPEG, PNG ili WebP.`); });
  try {
    for (const [side, quality] of steps) {
      const ratio = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * ratio);
      canvas.height = Math.round(bitmap.height * ratio);
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= limit) return new File([blob], 'slika.jpg', { type: 'image/jpeg' });
    }
  } finally { bitmap.close(); }
  throw new Error('Slika je prevelika. Izrežite je ili odaberite manju.');
}

export async function formWith(files: File[], values: Record<string, string> = {}) {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  // One at a time: four full-size photos at once can use up a phone's memory.
  for (const file of files) {
    if (file.type === 'application/pdf' && file.size > BUDGET) throw new Error('PDF može imati najviše 4 MB. Podijelite ga ili uslikajte stranicu.');
    form.append('files', file.type === 'application/pdf' ? file : await shrink(file, BUDGET / files.length));
  }
  return form;
}
