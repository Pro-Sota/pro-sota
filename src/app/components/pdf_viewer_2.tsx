
"use client";

import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Loader2,
} from "lucide-react";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

interface DocumentPdfViewerProps {
  url: string;
}

export default function DocumentPdfViewer({
  url,
}: DocumentPdfViewerProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  function changeZoom(value: number) {
    setScale((current) =>
      Math.min(2, Math.max(0.5, current + value)),
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => changeZoom(-0.1)}
            disabled={scale <= 0.5}
            aria-label="Diminuir zoom"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950]"
          >
            <ZoomOut size={17} />
          </button>

          <span className="min-w-12 text-center text-xs font-medium text-gray-600">
            {Math.round(scale * 100)}%
          </span>

          <button
            type="button"
            onClick={() => changeZoom(0.1)}
            disabled={scale >= 2}
            aria-label="Aumentar zoom"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950]"
          >
            <ZoomIn size={17} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setPageNumber((page) => Math.max(1, page - 1))
            }
            disabled={pageNumber <= 1}
            aria-label="Página anterior"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950]"
          >
            <ChevronLeft size={17} />
          </button>

          <span className="text-xs tabular-nums text-gray-600">
            {pageNumber} / {numPages || "—"}
          </span>

          <button
            type="button"
            onClick={() =>
              setPageNumber((page) =>
                Math.min(numPages, page + 1),
              )
            }
            disabled={pageNumber >= numPages}
            aria-label="Página seguinte"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#002950]"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-auto bg-gray-100 p-4">
        {loading && !error && (
          <div className="absolute inset-0 z-10 flex items-center justify-center">
            <div className="flex items-center gap-2 rounded-lg bg-white px-4 py-3 text-sm text-gray-600 shadow-sm">
              <Loader2
                size={18}
                className="animate-spin"
              />
              A carregar documento...
            </div>
          </div>
        )}

        {error ? (
          <div className="flex min-h-64 items-center justify-center text-sm text-red-600">
            Não foi possível visualizar este documento.
          </div>
        ) : (
          <Document
            file={url}
            loading={null}
            onLoadSuccess={({ numPages: total }) => {
              setNumPages(total);
              setPageNumber(1);
              setLoading(false);
            }}
            onLoadError={() => {
              setLoading(false);
              setError(true);
            }}
          >
            <div className="flex justify-center">
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderTextLayer
                renderAnnotationLayer
                className="max-w-full overflow-hidden bg-white shadow-md"
              />
            </div>
          </Document>
        )}
      </div>
    </div>
  );
}
