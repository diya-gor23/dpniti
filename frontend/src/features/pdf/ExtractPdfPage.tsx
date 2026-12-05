import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';

export function ExtractPdfPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(2);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dragging, setDragging] = useState(false);
  const [rendering, setRendering] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function renderPage(document: PDFDocumentProxy | null, pageNumber: number): Promise<void> {
    if (!document || !canvasRef.current) return;
    setRendering(true);
    setError('');
    try {
      const pdfPage = await document.getPage(pageNumber);
      const viewport = pdfPage.getViewport({ scale: 2 });
      const canvas = canvasRef.current;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is unavailable.');
      await pdfPage.render({ canvas, canvasContext: context, viewport }).promise;
    } catch (cause) {
      setError(`Error rendering page: ${cause instanceof Error ? cause.message : 'Unknown error'}`);
    } finally {
      setRendering(false);
    }
  }

  async function openPdf(file?: File): Promise<void> {
    setError('');
    setSuccess('');
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file');
      return;
    }
    try {
      const [pdfjs, worker] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      ]);
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      const document = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      setPdfDocument(document);
      await renderPage(document, page);
    } catch (cause) {
      setError(`Error loading PDF: ${cause instanceof Error ? cause.message : 'Unknown error'}`);
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>): void {
    void openPdf(event.target.files?.[0]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setDragging(false);
    void openPdf(event.dataTransfer.files[0]);
  }

  function downloadImage(): void {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        setError('Unable to create the image.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'calendar-page2.jpg';
      anchor.click();
      URL.revokeObjectURL(url);
      setSuccess('Image extracted successfully! Save it as "calendar-page2.jpg" in the images/academic folder.');
    }, 'image/jpeg', 0.95);
  }

  return (
    <main className="pdf-tool-page">
      <section className="tool-card-react">
        <h1 className="page-title">📄 Extract PDF Page to Image</h1>
        <div className="pdf-instructions">
          <h2>📝 How to use:</h2>
          <ol>
            <li>Upload the <strong>acad_cal.pdf</strong> file</li>
            <li>Enter page number (default is 2)</li>
            <li>Click "Extract &amp; Download Image"</li>
            <li>Save the image as <strong>calendar-page2.jpg</strong></li>
            <li>Move it to <strong>frontend/images/academic/</strong> folder</li>
          </ol>
        </div>
        <div
          className={`upload-area${dragging ? ' dragover' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click(); }}
        >
          <span className="upload-icon">📁</span>
          <h2>Click to upload PDF or drag and drop</h2>
          <p>Select acad_cal.pdf</p>
          <input accept=".pdf,application/pdf" hidden onChange={onFileChange} ref={inputRef} type="file" />
        </div>
        <label className="form-field">Page Number to Extract:
          <input
            max={pdfDocument?.numPages ?? undefined}
            min={1}
            onChange={(event) => {
              const nextPage = Number(event.target.value);
              setPage(nextPage);
              if (nextPage >= 1 && (!pdfDocument || nextPage <= pdfDocument.numPages)) {
                void renderPage(pdfDocument, nextPage);
              }
            }}
            type="number"
            value={page}
          />
        </label>
        {pdfDocument && <div className="canvas-container"><h2>Preview:</h2><canvas ref={canvasRef} /></div>}
        <button className="pdf-download-btn" disabled={!pdfDocument || rendering} onClick={downloadImage} type="button">Extract &amp; Download Image</button>
        {success && <p className="success-message">{success}</p>}
        {error && <p className="error-message" role="alert">{error}</p>}
      </section>
    </main>
  );
}
