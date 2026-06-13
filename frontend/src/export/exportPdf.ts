// frontend/src/export/exportPdf.ts
import { toPng } from "html-to-image";
import jsPDF from "jspdf";

type ExportPdfOptions = {
  fileName: string;
  pixelRatio?: number;
  marginMm?: number;
};

export async function exportElementAsPdf(
  el: HTMLElement,
  { fileName, pixelRatio = 2, marginMm = 8 }: ExportPdfOptions
) {
  // 1) DOM -> PNG(dataURL)
  const dataUrl = await toPng(el, {
    cacheBust: true,
    pixelRatio,
    backgroundColor: "white",
  });

  // 2) PNG -> Image
  const img = await loadImage(dataUrl);

  // 3) jsPDF（A4 / mm）
  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  const contentW = pageW - marginMm * 2;
  const contentH = pageH - marginMm * 2;

  // 画像をA4横幅に合わせた時の高さ（mm）
  const scale = contentW / img.width;
  const imgH_mm = img.height * scale;

  // 1ページに収まるならそのまま
  if (imgH_mm <= contentH) {
    pdf.addImage(img, "PNG", marginMm, marginMm, contentW, imgH_mm);
    pdf.save(safeName(fileName));
    return;
  }

  // 4) 長い場合：Canvasで縦にスライスして複数ページ化
  const pagePxH = Math.floor(contentH / scale); // 1ページ分の高さ(px)
  let yPx = 0;
  let pageIndex = 0;

  while (yPx < img.height) {
    const sliceH = Math.min(pagePxH, img.height - yPx);
    const sliceUrl = sliceImageToDataUrl(img, yPx, sliceH);

    if (pageIndex > 0) pdf.addPage();
    // スライスのmm換算高さ
    const sliceH_mm = sliceH * scale;

    pdf.addImage(sliceUrl, "PNG", marginMm, marginMm, contentW, sliceH_mm);

    yPx += sliceH;
    pageIndex++;
  }

  pdf.save(safeName(fileName));
}

function safeName(name: string) {
  // Windowsで落ちやすい文字を除去
  return name.replace(/[\\/:*?"<>|]/g, "_");
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function sliceImageToDataUrl(img: HTMLImageElement, yPx: number, hPx: number) {
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = hPx;

  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, yPx, img.width, hPx, 0, 0, img.width, hPx);

  return canvas.toDataURL("image/png");
}
