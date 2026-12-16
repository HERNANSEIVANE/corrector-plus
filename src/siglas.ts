import { SIGLAS_EXTRA } from './vocabulario-ar';
import { SIGLAS_DIARIOS } from './vocabulario-diarios';
// Siglas de uso común en la Argentina y en el trabajo. No van al diccionario (si no, «cmo» dejaría de
// marcarse y «CMO» aparecería entre las sugerencias): se aceptan solo escritas tal cual («AFIP», «PyME»)
// o con la «s» del plural («PyMEs», «ONGs»).
export const SIGLAS = new Set([
  // Estado, impuestos y trámites
  'AFIP', 'ARCA', 'ANSES', 'ARBA', 'AGIP', 'IGJ', 'DGI', 'DGA', 'CUIT', 'CUIL', 'CDI', 'CBU', 'CVU', 'DNI', 'IVA', 'IIBB',
  'SICOSS', 'SIPA', 'RENAPER', 'RNPA', 'DNRPA', 'VTV', 'RTO', 'CNRT', 'ANMAT', 'SENASA', 'INAL', 'INV', 'ENACOM', 'ENRE',
  'ENARGAS', 'INDEC', 'INTA', 'INTI', 'CONICET', 'BCRA', 'BNA', 'BICE', 'CNV', 'UIF', 'SSN', 'SRT', 'ART', 'PAMI',
  'IOMA', 'OSDE', 'SMVM', 'AUH', 'ATP', 'REPRO', 'PBI', 'IPC', 'CER', 'UVA', 'UVI', 'BADLAR', 'TNA', 'TEA', 'CFT',
  'MEP', 'CCL', 'ARS', 'USD', 'EUR', 'CABA', 'AMBA', 'PBA', 'GBA', 'CPCE', 'CPACF', 'CASI', 'CSJN', 'PJN', 'MPF',
  'DIU', 'SCBA', 'TOC', 'TOF', 'IPP', 'UFI', 'PFA', 'PNA', 'GNA', 'PSA', 'ANAC', 'AySA', 'YPF', 'ARSAT', 'ENARSA', 'EDENOR',
  'EDESUR', 'ABL', 'ARCO', 'COMEX', 'SIRA', 'SIMI', 'DJAI', 'MERCOSUR', 'ONU', 'OEA', 'FMI', 'BID', 'OMS', 'OIT', 'UE',
  'CGT', 'CTA', 'UOCRA', 'UOM', 'SMATA', 'UTA', 'UIA', 'CAME', 'CAC', 'CAMARCO', 'CAFMA', 'UNEPP', 'UBA', 'UTN',
  'UNLP', 'UNC', 'UADE', 'UCA', 'ITBA', 'UADE',
  // Sociedades y empresas
  'SRL', 'SA', 'SAS', 'SAU', 'SAIC', 'SACIF', 'SCA', 'SH', 'UTE', 'PyME', 'PYME', 'MiPyME', 'MIPYME', 'ONG', 'RSE',
  // Cargos y áreas
  'CEO', 'CFO', 'CTO', 'COO', 'CMO', 'CIO', 'CPO', 'CHRO', 'CRO', 'CSO', 'VP', 'RRHH', 'RR.HH', 'HR', 'IT', 'TI', 'PM',
  'PMO', 'QA', 'UX', 'UI', 'BI', 'SDR', 'BDR', 'KAM',
  // Negocio y tecnología
  'B2B', 'B2C', 'CRM', 'ERP', 'SaaS', 'API', 'APIs', 'URL', 'PDF', 'USB', 'QR', 'SMS', 'KPI', 'ROI', 'SEO', 'SEM', 'FAQ',
  'CV', 'PC', 'TV', 'GPS', 'LED', 'WiFi', 'IA', 'AI', 'IoT', 'SQL', 'HTML', 'CSS', 'JSON', 'XML', 'CSV', 'VPN', 'NDA',
  'OK', 'MVP', 'SLA', 'OKR', 'POS', 'ID', 'PIN', 'ATM', 'IP', 'DM', 'CC', 'CCO', 'PD', 'PS', 'NB', 'ASAP', 'FYI', 'EEUU',
  'EE.UU', 'UK',
]);

// Las que salieron de revisar el corpus (ver vocabulario-ar.ts).
for (const s of [...SIGLAS_EXTRA, ...SIGLAS_DIARIOS]) SIGLAS.add(s);

export const isSigla = (w: string): boolean => SIGLAS.has(w) || (/^[\p{Lu}\d][\p{L}\d.]*\p{Lu}s$/u.test(w) && SIGLAS.has(w.slice(0, -1)));
