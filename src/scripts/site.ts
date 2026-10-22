export {};
const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle');
const nav = document.querySelector<HTMLElement>('.main-nav');
function closeMenu() { nav?.classList.remove('open'); toggle?.setAttribute('aria-expanded', 'false'); toggle?.setAttribute('aria-label', 'Ouvrir le menu'); }
toggle?.addEventListener('click', () => {
  const open = nav?.classList.toggle('open') ?? false;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav?.classList.contains('open')) { closeMenu(); toggle?.focus(); } });
const photos = document.querySelector<HTMLInputElement>('#photos');
const list = document.querySelector<HTMLElement>('#file-list');
photos?.addEventListener('change', () => {
  list?.replaceChildren();
  const files = Array.from(photos.files ?? []);
  const error = files.length > 5 ? 'Vous pouvez sélectionner 5 photos maximum.' : files.some(file => file.size > 5 * 1024 * 1024) ? 'Chaque photo doit faire 5 Mo au maximum.' : files.reduce((sum, file) => sum + file.size, 0) > 15 * 1024 * 1024 ? 'Les photos doivent faire 15 Mo au maximum au total.' : files.some(file => !['image/jpeg','image/png','image/webp'].includes(file.type)) ? 'Formats acceptés : JPEG, PNG ou WebP.' : '';
  photos.setCustomValidity(error);
  if (error) { if (list) list.textContent = error; photos.reportValidity(); return; }
  files.forEach(file => { const badge = document.createElement('span'); badge.textContent = `${file.name} · ${(file.size / 1024 / 1024).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Mo`; list?.append(badge); });
});
const form = document.querySelector<HTMLFormElement>('.quote-form');
const formStatus = document.querySelector<HTMLElement>('#form-status');
form?.addEventListener('submit', async event => {
  event.preventDefault();
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (button) { button.disabled = true; button.textContent = 'Envoi en cours…'; }
  if (formStatus) formStatus.textContent = '';
  let failureMessage = 'L’envoi a échoué. Merci de me contacter directement par téléphone ou par e-mail.';
  try {
    const response = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    const result = await response.json();
    if (!response.ok) {
      if (typeof result.message === 'string') failureMessage = result.message;
      throw new Error('Échec de l’envoi');
    }
    window.location.assign('/merci/');
  } catch {
    if (formStatus) formStatus.textContent = failureMessage;
    if (button) { button.disabled = false; button.textContent = 'Envoyer ma demande'; }
  }
});
if (new URLSearchParams(location.search).has('devis') && formStatus) formStatus.textContent = 'L’envoi a échoué. Merci de me contacter directement au 06 21 16 23 15 ou par e-mail.';
