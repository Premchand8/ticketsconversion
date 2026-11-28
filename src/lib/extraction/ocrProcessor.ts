export interface OcrProgress {
  status: string;
  progress: number;
}

export async function runOcrOnCanvases(
  canvases: HTMLCanvasElement[],
  onProgress?: (info: OcrProgress) => void
): Promise<string> {
  const Tesseract = await import("tesseract.js");
  const texts: string[] = [];

  for (let i = 0; i < canvases.length; i += 1) {
    const result = await Tesseract.recognize(canvases[i], "eng", {
      logger: (m) => {
        if (onProgress && typeof m.progress === "number") {
          onProgress({
            status: `OCR page ${i + 1}/${canvases.length}: ${m.status}`,
            progress: (i + m.progress) / canvases.length,
          });
        }
      },
    });
    texts.push(result.data.text || "");
  }

  return texts.join("\n\n");
}

export function needsOcr(charCount: number): boolean {
  return charCount < 80;
}
