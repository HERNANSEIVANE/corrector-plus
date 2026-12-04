// A quién le estás escribiendo: se lee de la página (LinkedIn, Gmail, WhatsApp).
// Lo que no se encuentra queda vacío y se puede completar a mano antes de pegar.
import { parseAgendaName, type Keys } from './contactos';
import { emptyContact, splitName, type Contact } from './plantillas';

const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const first = (root: ParentNode, sels: string[]) => {
  for (const s of sels) {
    const el = root.querySelector(s);
    if (text(el)) return el;
  }
  return null;
};

export type Site = 'linkedin' | 'gmail' | 'whatsapp' | 'otro';
export function siteOf(host: string): Site {
  if (/(^|\.)linkedin\.com$/.test(host)) return 'linkedin';
  if (host === 'mail.google.com') return 'gmail';
  if (host === 'web.whatsapp.com') return 'whatsapp';
  return 'otro';
}

const fromName = (full: string, extra: Partial<Contact> = {}): Contact => ({ ...emptyContact(), ...splitName(full), ...extra });

// «Current company: Tacticasoft. Click to skip to experience card» → «Tacticasoft».
const companyLabel = (label: string) =>
  label
    .replace(/^(current company|empresa actual|empresa atual)\s*:\s*/i, '')
    .replace(/\.\s*(click|haz clic|hacé clic|clique).*$/i, '')
    .trim();

function linkedin(field: Element, doc: Document, loc: { pathname: string }): Contact {
  // Mensajes: la burbuja chica o la página de mensajes.
  const bubble = field.closest('.msg-overlay-conversation-bubble, [data-view-name*="message-overlay"]');
  if (bubble) {
    const name = first(bubble, ['.msg-overlay-bubble-header__title', 'h2', '[class*="bubble-header__title"]']);
    if (name) return fromName(text(name));
  }
  const thread = field.closest('.msg-convo-wrapper, .msg-thread, .scaffold-layout__detail, main');
  if (thread && loc.pathname.startsWith('/messaging')) {
    const name = first(doc, ['.msg-entity-lockup__entity-title', '#thread-detail-jump-target', '.msg-thread__link-to-profile h2', 'h2.msg-entity-lockup__entity-title']);
    const sub = first(doc, ['.msg-entity-lockup__entity-info', '.msg-entity-lockup__presence-status + div']);
    if (name) return fromName(text(name), { cargo: text(sub) });
  }
  // Perfil (incluida la nota de la invitación, que se abre encima del perfil).
  const top = doc.querySelector('main section:first-of-type') ?? doc.querySelector('main') ?? doc;
  const h1 = first(top, ['h1']);
  if (h1) {
    const headline = first(top, ['.text-body-medium.break-words', '[data-generated-suggestion-target]', 'h1 ~ div .text-body-medium']);
    const companyBtn = top.querySelector('[aria-label^="Current company"], [aria-label^="Empresa actual"], [aria-label^="Empresa atual"]');
    let empresa = companyBtn ? companyLabel(companyBtn.getAttribute('aria-label') ?? '') : '';
    let cargo = text(headline);
    // Titular «Gerente General en ACME» / «CEO @ ACME» / «Dueño | ACME».
    const at = /^(.*?)\s+(?:en|at|@|em|\|)\s+(.+)$/i.exec(cargo);
    if (at) {
      cargo = at[1]!.trim();
      empresa ||= at[2]!.split(/\s[|·•]\s/)[0]!.trim();
    }
    return fromName(text(h1), { cargo, empresa });
  }
  return emptyContact();
}

export type Detected = { contact: Contact; keys: Keys };
const none = (): Detected => ({ contact: emptyContact(), keys: {} });
// Un nombre agendado puede traer cargo y empresa: «Gaston Ferretti - Socio - Ferretti ABC - UNEPP - PYMES».
const agenda = (name: string, keys: Keys): Detected => ({ contact: parseAgendaName(name), keys: { ...keys, name } });

function gmail(field: Element, doc: Document): Detected {
  const compose = field.closest('[role="dialog"], .M9, .AD, .ip, .aoI, form') ?? field.closest('table') ?? doc;
  const chips = [...compose.querySelectorAll('[email], [data-hovercard-id*="@"]')];
  for (const chip of chips) {
    const email = chip.getAttribute('email') ?? chip.getAttribute('data-hovercard-id') ?? '';
    const name = chip.getAttribute('name') ?? chip.getAttribute('data-name') ?? text(chip);
    if (name && !name.includes('@')) return agenda(name, { email });
    if (email.includes('@')) return { contact: emptyContact(), keys: { email } };
  }
  // Respuesta dentro del hilo: el último que escribió.
  const senders = [...doc.querySelectorAll('h3 .gD[name], .gD[email]')];
  const last = senders[senders.length - 1];
  const name = last?.getAttribute('name') ?? text(last);
  const email = last?.getAttribute('email') ?? '';
  if (name && !name.includes('@')) return agenda(name, { email });
  return email ? { contact: emptyContact(), keys: { email } } : none();
}

function whatsapp(doc: Document): Detected {
  const header = doc.querySelector('#main header');
  if (!header) return none();
  const title = first(header, ['[data-testid="conversation-info-header-chat-title"]', 'span[dir="auto"][title]', 'span[dir="auto"]']);
  const name = title?.getAttribute('title') || text(title);
  // Número sin agendar: sirve para buscarlo en los contactos de Google.
  if (/^\+?[\d\s()-]{6,}$/.test(name)) return { contact: emptyContact(), keys: { phone: name } };
  return agenda(name, {});
}

// Lo que se lee de la página, más las claves (nombre, teléfono, email) para buscar en los contactos importados.
export function detect(field: Element, loc: { hostname: string; pathname: string } = field.ownerDocument.location): Detected {
  const doc = field.ownerDocument;
  try {
    switch (siteOf(loc.hostname)) {
      case 'linkedin': {
        const contact = linkedin(field, doc, loc);
        return { contact, keys: { name: `${contact.nombre} ${contact.apellido}`.trim() } };
      }
      case 'gmail':
        return gmail(field, doc);
      case 'whatsapp':
        return whatsapp(doc);
      default:
        return none();
    }
  } catch {
    return none();
  }
}

export const detectContact = (field: Element, loc?: { hostname: string; pathname: string }): Contact => detect(field, loc).contact;

// Gmail: el asunto del mismo borrador, si está vacío.
export function subjectField(field: Element): HTMLInputElement | null {
  const compose = field.closest('[role="dialog"], .M9, .AD, .ip, .aoI, form, table.iN');
  const input = compose?.querySelector('input[name="subjectbox"]');
  return input instanceof HTMLInputElement ? input : null;
}
