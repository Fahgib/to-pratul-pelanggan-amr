export const DIL_FIELDS = [
  { key: 'idpel', label: 'Idpel', aliases: ['IDPEL', 'ID PELANGGAN', 'ID_PEL', 'ID PEL'], textStrict: true },
  { key: 'trf', label: 'Trf', aliases: ['TRF', 'TARIF'], textStrict: true },
  { key: 'daya', label: 'Daya', aliases: ['DAYA'], textStrict: true },
  { key: 'nama', label: 'Nama', aliases: ['NAMA', 'NAMA PELANGGAN'], textStrict: false },
  { key: 'alamat', label: 'Alamat', aliases: ['ALAMAT', 'ALAMAT PELANGGAN'], textStrict: false },
  { key: 'rupiah', label: 'Rupiah', aliases: ['RUPIAH', 'RP'], textStrict: true },
  { key: 'koordinat_x', label: 'X', aliases: ['X', 'KOORDINAT X', 'KOOR X', 'LAT', 'LATITUDE'], textStrict: true },
  { key: 'koordinat_y', label: 'Y', aliases: ['Y', 'KOORDINAT Y', 'KOOR Y', 'LNG', 'LONGITUDE'], textStrict: true },
];

export const ALLOWED_HEADERS = DIL_FIELDS.map((f) => f.label);

export const normalizeHeader = (str) =>
  String(str || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

export function findMatchingHeader(headers, aliases) {
  const normAliases = aliases.map(normalizeHeader);
  for (const h of headers) {
    const nh = normalizeHeader(h);
    if (normAliases.includes(nh)) return h;
  }
  for (const h of headers) {
    const nh = normalizeHeader(h);
    if (normAliases.some((a) => a.length >= 4 && (nh.includes(a) || a.includes(nh)))) {
      return h;
    }
  }
  return null;
}
