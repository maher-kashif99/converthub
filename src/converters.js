// All conversions run fully in the browser — files never leave the device.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import { Document, Packer, Paragraph, TextRun } from 'docx';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function baseName(fileName) {
  return fileName.replace(/\.[^.]+$/, '');
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image file.'));
    };
    img.src = url;
  });
}

async function imageToCanvas(file, maxWidth = Infinity) {
  const img = await loadImage(file);
  const scale = Math.min(1, maxWidth / img.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Conversion failed.'))),
      type,
      quality
    )
  );
}

async function jpgToPng(file) {
  const canvas = await imageToCanvas(file);
  const blob = await canvasToBlob(canvas, 'image/png');
  downloadBlob(blob, `${baseName(file.name)}.png`);
  return 'Your PNG image has been downloaded.';
}

async function pngToJpg(file) {
  const canvas = await imageToCanvas(file);
  const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
  downloadBlob(blob, `${baseName(file.name)}.jpg`);
  return 'Your JPG image has been downloaded.';
}

async function compressImage(file) {
  const canvas = await imageToCanvas(file, 1600);
  const blob = await canvasToBlob(canvas, 'image/jpeg', 0.62);
  downloadBlob(blob, `${baseName(file.name)}-compressed.jpg`);
  const saved = Math.max(0, Math.round((1 - blob.size / file.size) * 100));
  return `Compressed image downloaded — about ${saved}% smaller than the original.`;
}

async function imagesToPdf(files) {
  const pdf = await PDFDocument.create();
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const image =
      file.type === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
    const page = pdf.addPage([image.width, image.height]);
    page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
  }
  const pdfBytes = await pdf.save();
  downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'converthub-images.pdf');
  return `PDF with ${files.length} page(s) has been downloaded.`;
}

async function mergePdfs(files) {
  if (files.length < 2) throw new Error('Please choose at least two PDF files to merge.');
  const merged = await PDFDocument.create();
  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }
  const pdfBytes = await merged.save();
  downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'converthub-merged.pdf');
  return `${files.length} PDF files merged and downloaded.`;
}

async function openPdf(file) {
  const data = new Uint8Array(await file.arrayBuffer());
  return pdfjsLib.getDocument({ data }).promise;
}

async function pdfToJpg(file) {
  const pdf = await openPdf(file);
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
  downloadBlob(blob, `${baseName(file.name)}-page1.jpg`);
  return 'First page downloaded as a JPG image.';
}

async function pdfToWord(file) {
  const pdf = await openPdf(file);
  const paragraphs = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();
    let line = '';
    for (const item of textContent.items) {
      line += item.str;
      if (item.hasEOL) {
        if (line.trim()) paragraphs.push(line.trim());
        line = '';
      } else {
        line += ' ';
      }
    }
    if (line.trim()) paragraphs.push(line.trim());
  }
  if (paragraphs.length === 0) {
    throw new Error('No readable text was found in this PDF (it may be a scanned image).');
  }
  const doc = new Document({
    sections: [
      {
        children: paragraphs.map(
          (text) => new Paragraph({ children: [new TextRun(text)] })
        ),
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, `${baseName(file.name)}.docx`);
  return 'Word document downloaded. Note: text is extracted, so complex PDF formatting is simplified.';
}

async function wordToPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const text = result.value.trim();
  if (!text) throw new Error('No readable text was found in this Word document.');

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontSize = 12;
  const lineHeight = 17;
  const margin = 56;
  const pageWidth = 595;
  const pageHeight = 842;
  const maxWidth = pageWidth - margin * 2;

  // Wrap the extracted text into lines that fit the page.
  const lines = [];
  for (const rawLine of text.split('\n')) {
    if (!rawLine.trim()) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of rawLine.split(/\s+/)) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }

  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;
  for (const line of lines) {
    if (y < margin) {
      page = pdf.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    if (line) {
      page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.12) });
    }
    y -= lineHeight;
  }

  const pdfBytes = await pdf.save();
  downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `${baseName(file.name)}.pdf`);
  return 'PDF downloaded. Note: text layout is kept simple, so complex Word formatting is simplified.';
}


// ---------- Extra PDF tools (iLovePDF-style, all client-side) ----------
import { degrees } from 'pdf-lib';
import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';

function parsePageList(text, totalPages) {
  const pages = [];
  for (const part of String(text || '').split(',')) {
    const piece = part.trim();
    if (!piece) continue;
    const range = piece.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      for (let p = Math.min(start, end); p <= Math.max(start, end); p++) pages.push(p);
    } else if (/^\d+$/.test(piece)) {
      pages.push(Number(piece));
    } else {
      throw new Error(`"${piece}" is not a valid page number or range.`);
    }
  }
  const valid = pages.filter((p) => p >= 1 && p <= totalPages);
  if (valid.length === 0) {
    throw new Error(`Please enter page numbers between 1 and ${totalPages}.`);
  }
  return valid;
}

async function loadPdfLib(file) {
  return PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
}

async function savePdf(pdf, fileName, message) {
  const bytes = await pdf.save({ useObjectStreams: true });
  downloadBlob(new Blob([bytes], { type: 'application/pdf' }), fileName);
  return message;
}

async function splitPdf(file, option) {
  const source = await loadPdfLib(file);
  const pages = parsePageList(option, source.getPageCount());
  const out = await PDFDocument.create();
  const copied = await out.copyPages(source, pages.map((p) => p - 1));
  copied.forEach((page) => out.addPage(page));
  return savePdf(out, `${baseName(file.name)}-split.pdf`, `Extracted ${pages.length} page(s) into a new PDF.`);
}

async function compressPdf(file) {
  const pdf = await loadPdfLib(file);
  const bytes = await pdf.save({ useObjectStreams: true });
  downloadBlob(new Blob([bytes], { type: 'application/pdf' }), `${baseName(file.name)}-compressed.pdf`);
  const change = Math.round((1 - bytes.length / file.size) * 100);
  return change > 0
    ? `Compressed PDF downloaded — about ${change}% smaller.`
    : 'PDF rebuilt and downloaded. This file was already well compressed, so the size is similar.';
}

async function rotatePdf(file, option) {
  const angle = Number(option) || 90;
  const pdf = await loadPdfLib(file);
  pdf.getPages().forEach((page) => {
    page.setRotation(degrees((page.getRotation().angle + angle) % 360));
  });
  return savePdf(pdf, `${baseName(file.name)}-rotated.pdf`, `All pages rotated by ${angle} degrees.`);
}

async function organizePdf(file, option) {
  const source = await loadPdfLib(file);
  const order = parsePageList(option, source.getPageCount());
  const out = await PDFDocument.create();
  const copied = await out.copyPages(source, order.map((p) => p - 1));
  copied.forEach((page) => out.addPage(page));
  return savePdf(out, `${baseName(file.name)}-organized.pdf`, `Pages rearranged in the order: ${order.join(', ')}.`);
}

async function removePages(file, option) {
  const source = await loadPdfLib(file);
  const total = source.getPageCount();
  const remove = new Set(parsePageList(option, total));
  const keep = [];
  for (let p = 1; p <= total; p++) if (!remove.has(p)) keep.push(p);
  if (keep.length === 0) throw new Error('You cannot remove every page of the PDF.');
  const out = await PDFDocument.create();
  const copied = await out.copyPages(source, keep.map((p) => p - 1));
  copied.forEach((page) => out.addPage(page));
  return savePdf(out, `${baseName(file.name)}-cleaned.pdf`, `Removed ${remove.size} page(s). ${keep.length} page(s) remain.`);
}

async function watermarkPdf(file, option) {
  const text = String(option || 'CONFIDENTIAL').trim() || 'CONFIDENTIAL';
  const pdf = await loadPdfLib(file);
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(28, Math.min(64, width / Math.max(6, text.length * 0.72)));
    const textWidth = font.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: width / 2 - textWidth / 2.8,
      y: height / 2 - size / 2,
      size,
      font,
      color: rgb(0.85, 0.3, 0.05),
      opacity: 0.22,
      rotate: degrees(35),
    });
  }
  return savePdf(pdf, `${baseName(file.name)}-watermarked.pdf`, `Watermark "${text}" added to every page.`);
}

async function pageNumbersPdf(file) {
  const pdf = await loadPdfLib(file);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();
  pages.forEach((page, index) => {
    const { width } = page.getSize();
    const label = `${index + 1} / ${pages.length}`;
    page.drawText(label, {
      x: width / 2 - font.widthOfTextAtSize(label, 11) / 2,
      y: 28,
      size: 11,
      font,
      color: rgb(0.35, 0.35, 0.35),
    });
  });
  return savePdf(pdf, `${baseName(file.name)}-numbered.pdf`, 'Page numbers added to every page.');
}

async function signPdf(file, option) {
  const name = String(option || '').trim();
  if (!name) throw new Error('Please type your signature name first.');
  const pdf = await loadPdfLib(file);
  const font = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const small = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.getPages()[pdf.getPageCount() - 1];
  const { width } = page.getSize();
  const x = width - 240;
  page.drawText(name, { x, y: 84, size: 26, font, color: rgb(0.08, 0.08, 0.35) });
  page.drawLine({ start: { x, y: 74 }, end: { x: x + 190, y: 74 }, thickness: 1, color: rgb(0.4, 0.4, 0.4) });
  page.drawText(`Signed on ${new Date().toLocaleDateString()}`, {
    x, y: 58, size: 9, font: small, color: rgb(0.45, 0.45, 0.45),
  });
  return savePdf(pdf, `${baseName(file.name)}-signed.pdf`, 'Signature added to the last page.');
}

async function editPdf(file, option) {
  const text = String(option || '').trim();
  if (!text) throw new Error('Please type the text to add first.');
  const pdf = await loadPdfLib(file);
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = pdf.getPages()[0];
  const { height } = page.getSize();
  page.drawText(text.slice(0, 110), {
    x: 48, y: height - 44, size: 15, font, color: rgb(0.07, 0.07, 0.07),
  });
  return savePdf(pdf, `${baseName(file.name)}-edited.pdf`, 'Text added to the first page.');
}

async function cropPdf(file, option) {
  const percent = Math.min(40, Math.max(1, Number(option) || 10));
  const pdf = await loadPdfLib(file);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const mx = (width * percent) / 100;
    const my = (height * percent) / 100;
    page.setCropBox(mx, my, width - mx * 2, height - my * 2);
  }
  return savePdf(pdf, `${baseName(file.name)}-cropped.pdf`, `Cropped ${percent}% margin from every side.`);
}

async function pdfMetadata(file, option) {
  const title = String(option || '').trim();
  const pdf = await loadPdfLib(file);
  if (title) pdf.setTitle(title);
  pdf.setAuthor('');
  pdf.setCreator('ConvertHub');
  pdf.setProducer('ConvertHub');
  return savePdf(pdf, `${baseName(file.name)}-metadata.pdf`, title ? `Document title set to "${title}".` : 'Metadata cleaned.');
}

async function extractPdfLines(file) {
  const pdf = await openPdf(file);
  const pagesLines = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const lines = [];
    let line = '';
    for (const item of textContent.items) {
      line += item.str;
      if (item.hasEOL) {
        if (line.trim()) lines.push(line.trim());
        line = '';
      } else {
        line += ' ';
      }
    }
    if (line.trim()) lines.push(line.trim());
    pagesLines.push(lines);
  }
  return pagesLines;
}

async function pdfToText(file) {
  const pagesLines = await extractPdfLines(file);
  const text = pagesLines.map((lines) => lines.join('\n')).join('\n\n');
  if (!text.trim()) throw new Error('No readable text was found in this PDF (it may be a scanned image).');
  downloadBlob(new Blob([text], { type: 'text/plain' }), `${baseName(file.name)}.txt`);
  return 'Text file downloaded.';
}

async function pdfToExcel(file) {
  const pagesLines = await extractPdfLines(file);
  const rows = [];
  pagesLines.forEach((lines, index) => {
    rows.push([`--- Page ${index + 1} ---`]);
    lines.forEach((line) => rows.push(line.split(/\s{2,}|\t/).map((cell) => cell.trim())));
  });
  if (rows.length <= pagesLines.length) throw new Error('No readable text was found in this PDF.');
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Extracted Text');
  const bytes = XLSX.write(book, { bookType: 'xlsx', type: 'array' });
  downloadBlob(
    new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${baseName(file.name)}.xlsx`
  );
  return 'Excel file downloaded with the extracted text lines.';
}

async function textLinesToPdf(lines, fileName, message) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const size = 11.5;
  const margin = 52;
  const pageWidth = 595;
  const pageHeight = 842;
  const maxWidth = pageWidth - margin * 2;
  const wrapped = [];
  for (const raw of lines) {
    const clean = String(raw ?? '').replace(/[^\x20-\x7E]/g, '');
    if (!clean.trim()) { wrapped.push(''); continue; }
    let current = '';
    for (const word of clean.split(/\s+/)) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) > maxWidth && current) {
        wrapped.push(current);
        current = word;
      } else current = candidate;
    }
    if (current) wrapped.push(current);
  }
  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;
  for (const line of wrapped) {
    if (y < margin) { page = pdf.addPage([pageWidth, pageHeight]); y = pageHeight - margin; }
    if (line) page.drawText(line, { x: margin, y, size, font, color: rgb(0.1, 0.1, 0.1) });
    y -= 16;
  }
  return savePdf(pdf, fileName, message);
}

async function excelToPdf(file) {
  const book = XLSX.read(await file.arrayBuffer());
  const sheet = book.Sheets[book.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  if (!rows.length) throw new Error('No data was found in this spreadsheet.');
  const lines = rows.map((row) => row.map((cell) => String(cell)).join('   |   '));
  return textLinesToPdf(lines, `${baseName(file.name)}.pdf`, 'PDF table downloaded from your spreadsheet.');
}

async function pdfToPowerpoint(file) {
  const pagesLines = await extractPdfLines(file);
  const pptx = new PptxGenJS();
  pagesLines.forEach((lines, index) => {
    const slide = pptx.addSlide();
    slide.addText(lines[0] || `Page ${index + 1}`, {
      x: 0.6, y: 0.4, w: 8.8, h: 0.8, fontSize: 26, bold: true, color: '111111',
    });
    slide.addText(lines.slice(1).join('\n') || '', {
      x: 0.6, y: 1.4, w: 8.8, h: 4.6, fontSize: 15, color: '333333', valign: 'top',
    });
  });
  await pptx.writeFile({ fileName: `${baseName(file.name)}.pptx` });
  return `PowerPoint downloaded with ${pagesLines.length} slide(s). Note: slides are text based.`;
}

async function powerpointToPdf(file) {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  if (!slideNames.length) throw new Error('No slides were found in this PowerPoint file.');
  const lines = [];
  for (let i = 0; i < slideNames.length; i++) {
    const xml = await zip.files[slideNames[i]].async('string');
    const texts = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]);
    lines.push(`--- Slide ${i + 1} ---`, ...texts, '');
  }
  return textLinesToPdf(lines, `${baseName(file.name)}.pdf`, 'PDF downloaded from your presentation text.');
}

async function textToPdf(file) {
  const text = await file.text();
  if (!text.trim()) throw new Error('This text file is empty.');
  return textLinesToPdf(text.split('\n'), `${baseName(file.name)}.pdf`, 'PDF downloaded.');
}

async function htmlToPdf(file) {
  const html = await file.text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const text = (doc.body?.innerText || '').trim();
  if (!text) throw new Error('No readable text was found in this HTML file.');
  return textLinesToPdf(text.split('\n'), `${baseName(file.name)}.pdf`, 'PDF downloaded from your HTML file.');
}

async function pdfToPng(file) {
  const pdf = await openPdf(file);
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  const blob = await canvasToBlob(canvas, 'image/png');
  downloadBlob(blob, `${baseName(file.name)}-page1.png`);
  return 'First page downloaded as a PNG image.';
}

async function resizeImage(file, option) {
  const width = Math.round(Number(option) || 800);
  if (width < 16 || width > 8000) throw new Error('Please enter a width between 16 and 8000 pixels.');
  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((img.naturalHeight * width) / img.naturalWidth);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const isPng = file.type === 'image/png';
  const blob = await canvasToBlob(canvas, isPng ? 'image/png' : 'image/jpeg', 0.92);
  downloadBlob(blob, `${baseName(file.name)}-${width}px.${isPng ? 'png' : 'jpg'}`);
  return `Image resized to ${canvas.width} × ${canvas.height} pixels and downloaded.`;
}

// Runs the converter for a tool id. Returns a success message.
export async function convert(toolId, files, option = '') {
  if (!files || files.length === 0) throw new Error('Please choose a file first.');
  const file = files[0];
  switch (toolId) {
    case 'pdf-merger': return mergePdfs(files);
    case 'split-pdf': return splitPdf(file, option);
    case 'compress-pdf': return compressPdf(file);
    case 'rotate-pdf': return rotatePdf(file, option);
    case 'organize-pdf': return organizePdf(file, option);
    case 'remove-pages': return removePages(file, option);
    case 'watermark-pdf': return watermarkPdf(file, option);
    case 'page-numbers': return pageNumbersPdf(file);
    case 'sign-pdf': return signPdf(file, option);
    case 'edit-pdf': return editPdf(file, option);
    case 'crop-pdf': return cropPdf(file, option);
    case 'pdf-metadata': return pdfMetadata(file, option);
    case 'pdf-to-word': return pdfToWord(file);
    case 'word-to-pdf': return wordToPdf(file);
    case 'pdf-to-excel': return pdfToExcel(file);
    case 'excel-to-pdf': return excelToPdf(file);
    case 'pdf-to-powerpoint': return pdfToPowerpoint(file);
    case 'powerpoint-to-pdf': return powerpointToPdf(file);
    case 'pdf-to-text': return pdfToText(file);
    case 'text-to-pdf': return textToPdf(file);
    case 'html-to-pdf': return htmlToPdf(file);
    case 'pdf-to-jpg': return pdfToJpg(file);
    case 'pdf-to-png': return pdfToPng(file);
    case 'jpg-to-pdf': return imagesToPdf(files);
    case 'jpg-to-png': return jpgToPng(file);
    case 'png-to-jpg': return pngToJpg(file);
    case 'image-compressor': return compressImage(file);
    case 'image-resizer': return resizeImage(file, option);
    default: throw new Error('Unknown tool.');
  }
}
