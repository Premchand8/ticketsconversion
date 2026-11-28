export interface PdfTextResult {
  text: string;
  pageCount: number;
  charCount: number;
  meaningful: boolean;
  pageTexts: string[];
}

function getPdfJs() {
  return import("pdfjs-dist");
}

function configureWorker(
  pdfjs: Awaited<ReturnType<typeof getPdfJs>>
) {
  if (typeof window === "undefined") return;
  // Served from /public for reliable Next.js browser loading
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
}

function joinTextItems(items: Array<{ str?: string; hasEOL?: boolean }>): string {
  let text = "";
  for (const item of items) {
    text += item.str || "";
    if (item.hasEOL) text += "\n";
    else text += " ";
  }
  return text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export async function extractTextFromPdfFile(file: File): Promise<PdfTextResult> {
  const buffer = await file.arrayBuffer();
  return extractTextFromArrayBuffer(buffer);
}

export async function extractTextFromArrayBuffer(
  data: ArrayBuffer
): Promise<PdfTextResult> {
  const pdfjs = await getPdfJs();
  configureWorker(pdfjs);

  // Copy the buffer — pdf.js may transfer/detach the original ArrayBuffer
  const loadingTask = pdfjs.getDocument({ data: data.slice(0) });
  const pdf = await loadingTask.promise;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const items = content.items as Array<{ str?: string; hasEOL?: boolean }>;
    pageTexts.push(joinTextItems(items));
  }

  const text = pageTexts.join("\n\n");
  const charCount = text.replace(/\s+/g, "").length;

  return {
    text,
    pageCount: pdf.numPages,
    charCount,
    meaningful: charCount >= 80,
    pageTexts,
  };
}

export async function renderPdfPagesToCanvases(
  data: ArrayBuffer,
  maxPages = 2
): Promise<HTMLCanvasElement[]> {
  const pdfjs = await getPdfJs();
  configureWorker(pdfjs);

  const pdf = await pdfjs.getDocument({ data: data.slice(0) }).promise;
  const canvases: HTMLCanvasElement[] = [];
  const limit = Math.min(pdf.numPages, maxPages);

  for (let pageNum = 1; pageNum <= limit; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const context = canvas.getContext("2d");
    if (!context) continue;
    await page.render({ canvasContext: context, viewport }).promise;
    canvases.push(canvas);
  }

  return canvases;
}
