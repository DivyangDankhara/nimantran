import Papa from "papaparse";
import * as XLSX from "xlsx";

export interface ParsedSheet {
  headers: string[];
  rows: Record<string, string>[];
}

/** Parse a guest list from CSV (papaparse) or XLSX (SheetJS) into headers + string rows. */
export async function parseGuestFile(file: File): Promise<ParsedSheet> {
  return file.name.toLowerCase().endsWith(".csv") ? parseCsv(file) : parseXlsx(file);
}

function parseCsv(file: File): Promise<ParsedSheet> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const headers = result.meta.fields ?? [];
        resolve({ headers, rows: result.data.map(normalizeRow) });
      },
      error: (error: Error) => reject(error),
    });
  });
}

async function parseXlsx(file: File): Promise<ParsedSheet> {
  const workbook = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: "array" });
  const sheetName = workbook.SheetNames[0];
  const sheet = sheetName ? workbook.Sheets[sheetName] : undefined;
  if (!sheet) return { headers: [], rows: [] };

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" });
  const headers = (matrix[0] ?? []).map((h) => String(h)).filter((h) => h.length > 0);
  const rows = matrix.slice(1).map((arr) => {
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      const cell = arr[i];
      row[h] = cell == null ? "" : String(cell);
    });
    return row;
  });
  return { headers, rows };
}

function normalizeRow(raw: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) out[k] = v == null ? "" : String(v);
  return out;
}
