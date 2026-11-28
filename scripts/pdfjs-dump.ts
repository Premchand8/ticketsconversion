import fs from "node:fs";
import path from "node:path";

async function main() {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const file = process.argv[2] || "samples/POOJARI_MADHAN_17-08.pdf";
  const data = new Uint8Array(fs.readFileSync(file));
  const pdf = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let pageText = "";
    for (const item of content.items as Array<{ str?: string; hasEOL?: boolean }>) {
      pageText += item.str || "";
      pageText += item.hasEOL ? "\n" : " ";
    }
    text += `${pageText.trim()}\n\n`;
  }
  const out = path.join("samples", "_extracted", `${path.basename(file)}.pdfjs.txt`);
  fs.writeFileSync(out, text);
  console.log(`Wrote ${out} (${text.length} chars)`);
  console.log("---PREVIEW---");
  console.log(text.slice(0, 2000));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
