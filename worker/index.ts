const MAX_BODY = 16 * 1024 * 1024;
const failure = 'L’envoi est momentanément indisponible. Merci de me contacter au 06 21 16 23 15 ou à naoned-atelier44@gmail.com.';
function reply(request: Request, status: number, message: string): Response {
  if (request.headers.get('Accept')?.includes('application/json')) return Response.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });
  return new Response(null, { status: 303, headers: { Location: status < 400 ? '/merci/' : '/?devis=erreur#devis', 'Cache-Control': 'no-store' } });
}
async function boundedBody(request: Request): Promise<ArrayBuffer> {
  if (!request.body) throw new Error('empty');
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY) { await reader.cancel(); throw new Error('large'); }
    parts.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.length; }
  return bytes.buffer;
}
export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (url.pathname !== '/api/devis') return new Response('Page introuvable', { status: 404 });
    if (request.method !== 'POST') return new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'POST' } });
    if (request.headers.get('Origin') !== url.origin) return reply(request, 403, 'Origine de la demande non autorisée.');
    const { success } = await env.QUOTE_RATE_LIMITER.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
    if (!success) return reply(request, 429, 'Trop de demandes. Veuillez réessayer dans une minute.');
    if (!request.headers.get('Content-Type')?.startsWith('multipart/form-data')) return reply(request, 400, 'Format de demande incorrect.');
    if (Number(request.headers.get('Content-Length')) > MAX_BODY) return reply(request, 413, 'Les photos sont trop volumineuses (15 Mo au total).');
    let form: FormData;
    try {
      form = await new Response(await boundedBody(request), { headers: { 'Content-Type': request.headers.get('Content-Type')! } }).formData();
    } catch { return reply(request, 400, 'Demande invalide ou trop volumineuse (15 Mo au total).'); }
    if (form.get('website')) return reply(request, 200, 'Demande envoyée.');
    const field = (name: string) => typeof form.get(name) === 'string' ? String(form.get(name)).trim() : '';
    const name = field('name'), phone = field('phone'), email = field('email'), city = field('city'), project = field('project'), message = field('message');
    if (!name || name.length > 150 || !/^[+\d\s().-]{6,30}$/.test(phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || city.length > 150 || !['Électricité','Rénovation','Cuisine','Agencement','Dépannage','Autre'].includes(project) || !message || message.length > 10000 || field('consent') !== '1') return reply(request, 400, 'Veuillez vérifier les champs obligatoires et accepter l’utilisation de vos informations.');
    const photos = form.getAll('photos[]').filter((value): value is File => value instanceof File && value.size > 0);
    if (photos.length > 5 || photos.some(file => file.size > 5 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) || photos.reduce((sum, file) => sum + file.size, 0) > 15 * 1024 * 1024) return reply(request, 400, 'Maximum 5 photos JPEG, PNG ou WebP, 5 Mo chacune et 15 Mo au total.');
    const attachments = await Promise.all(photos.map(async (file, index) => ({ content: await file.arrayBuffer(), filename: `chantier-${index + 1}.${file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1]}`, type: file.type, disposition: 'attachment' as const })));
    const text = `Nouvelle demande de devis\n\nNom : ${name}\nTéléphone : ${phone}\nE-mail : ${email}\nCommune : ${city}\nProjet : ${project}\n\n${message}\n\nConsentement au contact : oui`;
    try {
      await env.EMAIL.send({ from: { email: 'devis@naonedatelier.fr', name: 'NAONED ATELIER' }, to: 'naoned-atelier44@gmail.com', replyTo: email, subject: `Demande de devis — ${project}`, text, html: `<pre>${text.replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]!)}</pre>`, attachments });
      return reply(request, 200, 'Votre demande a bien été envoyée.');
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string' && /^E_[A-Z_]+$/.test(error.code) ? error.code : 'UNKNOWN';
      console.error(JSON.stringify({ event: 'quote_email_failed', code }));
      return reply(request, 503, failure);
    }
  },
} satisfies ExportedHandler<Env>;
