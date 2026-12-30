// Export to CSV and Excel

import { flattenColumns } from "./columns";
import { forEachBodyRow } from "./selection";

// Texts starting with these characters are run as formulas by spreadsheets, unless
// they are numbers: with a quote before, they are displayed as text
function escapeFormula(value) {
  if (typeof value !== "string" || !/^[=+\-@\t\r]/.test(value)) return value;
  return value.trim() !== "" && !isNaN(Number(value)) ? value : "'" + value;
}

function csvEscape(value, sep) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) value = value.map((v) => (v && typeof v === "object" ? v.y : v)).join(" ");
  else if (typeof value === "object") value = JSON.stringify(value);
  const text = String(value);
  if (text.indexOf(sep) >= 0 || /["\r\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
  return text;
}

function downloadBlob(content, type, filename) {
  const blob = new Blob([content], { type: type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}

// Data as displayed (sorted and filtered): titles, groups of grouped headers, and rows
// with values from data or as formatted in the table
function tableData(table, x, formatted) {
  const groups = [];
  const columns = [];
  (table.options.columns || []).forEach((col) => {
    if (Array.isArray(col.columns)) {
      flattenColumns(col.columns).forEach((leaf) => {
        columns.push(leaf);
        groups.push(typeof col.title === "string" ? col.title : "");
      });
    } else {
      columns.push(col);
      groups.push(null);
    }
  });
  const keep = columns.map((col) => col.field !== x.selectionField && !col.vtablerActions);
  const allFields = columns.map((col) => col.field);
  const cols = columns.filter((col, i) => keep[i]);
  const rows = [];
  const firstCol = cols.length > 0 ? allFields.indexOf(cols[0].field) : 0;
  forEachBodyRow(table, Math.max(firstCol, 0), (row, record) => {
    rows.push(cols.map((col) => (formatted ? table.getCellValue(allFields.indexOf(col.field), row) : record[col.field])));
  });
  return {
    fields: cols.map((col) => col.field),
    titles: cols.map((col) => (typeof col.title === "string" ? col.title : col.field)),
    groups: groups.filter((g, i) => keep[i]),
    rows: rows
  };
}

function tableToCsv(table, x, options) {
  const sep = options.sep || ",";
  const data = tableData(table, x, options.formatted);
  const cell = (v) => csvEscape(options.escapeFormulas ? escapeFormula(v) : v, sep);
  const lines = [data.titles.map(cell).join(sep)];
  data.rows.forEach((row) => lines.push(row.map(cell).join(sep)));
  return lines.join("\r\n");
}

function cellToExcel(value, type, formatted) {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.map((v) => (v && typeof v === "object" ? v.y : v)).join(" ");
  if (typeof value === "object") return JSON.stringify(value);
  if (!formatted && typeof value === "string" && (type === "date" || type === "datetime")) {
    const date = new Date(type === "date" ? value + "T00:00:00Z" : value);
    if (!isNaN(date.getTime())) return date;
  }
  return value;
}

function tableToExcel(table, x, options) {
  const ExcelJS = window.vtablerExcel.ExcelJS;
  const data = tableData(table, x, options.formatted);
  const types = data.fields.map((f) => (x.fieldTypes || {})[f]);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(options.sheet || "Sheet1");
  let headerRows = 1;
  if (data.groups.some((g) => g !== null)) {
    headerRows = 2;
    sheet.addRow(data.groups.map((g, i) => (g === null ? data.titles[i] : g)));
    sheet.addRow(data.titles);
    // merge cells of groups, and of columns not in a group
    let i = 0;
    while (i < data.groups.length) {
      if (data.groups[i] === null) {
        sheet.mergeCells(1, i + 1, 2, i + 1);
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < data.groups.length && data.groups[j + 1] === data.groups[i]) j++;
      if (j > i) sheet.mergeCells(1, i + 1, 1, j + 1);
      i = j + 1;
    }
  } else {
    sheet.addRow(data.titles);
  }
  for (let r = 1; r <= headerRows; r++) {
    sheet.getRow(r).font = { bold: true };
    sheet.getRow(r).alignment = { vertical: "middle", horizontal: "center" };
  }
  data.rows.forEach((row) => sheet.addRow(row.map((v, i) => cellToExcel(v, types[i], options.formatted))));
  sheet.columns.forEach((column, i) => {
    if (types[i] === "date" && !options.formatted) column.numFmt = "yyyy-mm-dd";
    if (types[i] === "datetime" && !options.formatted) column.numFmt = "yyyy-mm-dd hh:mm:ss";
    const lengths = [String(data.titles[i]).length].concat(
      data.rows.slice(0, 200).map((row) => (row[i] === null || row[i] === undefined ? 0 : String(row[i]).length))
    );
    column.width = Math.min(Math.max(...lengths, 6) + 2, 50);
  });
  sheet.views = [{ state: "frozen", ySplit: headerRows }];
  return workbook.xlsx.writeBuffer();
}

export function exportTable(table, x, options) {
  options = options || {};
  const format = options.format || "csv";
  if (format === "csv") {
    const filename = options.filename || "table.csv";
    // BOM so that Excel reads UTF-8 correctly
    downloadBlob("﻿" + tableToCsv(table, x, options), "text/csv;charset=utf-8", filename);
  } else if (format === "xlsx") {
    if (!window.vtablerExcel) {
      console.warn("vtabler: Excel export requires `vtable(export_excel = TRUE)`.");
      return;
    }
    const filename = options.filename || "table.xlsx";
    tableToExcel(table, x, options).then(
      (buffer) => downloadBlob(buffer, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", filename),
      (error) => console.error("vtabler: Excel export failed:", error)
    );
  }
}
