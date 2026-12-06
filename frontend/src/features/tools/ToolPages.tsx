import { useEffect, useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import readXlsxFile from 'read-excel-file/browser';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import './tools.css';

type TableData = (string | number | boolean)[][];

function useTimetable(division: string) {
  return useQuery({
    queryKey: ['timetable', division],
    queryFn: async (): Promise<TableData> => {
      const fileName = `/documents/Div${division}.xlsx`;
      const response = await fetch(fileName);
      if (!response.ok) throw new Error(`Failed to load file: ${fileName}`);
      const sheets = await readXlsxFile(await response.blob());
      const rows = sheets[0]?.data;
      if (!rows) throw new Error('The timetable file does not contain a worksheet.');
      return rows.map((row) => row.map((cell) => cell instanceof Date ? cell.toLocaleString() : cell ?? ''));
    },
  });
}

export function TimetablePage() {
  const [params] = useSearchParams();
  const requestedDivision = params.get('div') || '1';
  const division = /^[1-7]$/.test(requestedDivision) ? requestedDivision : '1';
  const { data, error, isLoading } = useTimetable(division);

  return (
    <main className="tool-page timetable-page">
      <section className="timetable-container">
        <Link to="/dashboard" className="tool-back">← Back to Dashboard</Link>
        <h1>Division {division} Timetable</h1>
        <p className="tool-info">Class Schedule for Division {division}</p>
        {isLoading && <div className="tool-loading" role="status">Loading timetable…</div>}
        {error && <div className="tool-error" role="alert"><strong>Error:</strong> {error.message}<br />Please ensure the file exists and try again.</div>}
        {data && <table><thead><tr>{(data[0] || []).map((cell, index) => <th key={index}>{cell || 'Time'}</th>)}</tr></thead>
          <tbody>{data.slice(1).map((row, rowIndex) => <tr key={rowIndex}>{(data[0] || []).map((_, index) => <td key={index}>{row[index] || '-'}</td>)}</tr>)}</tbody>
        </table>}
      </section>
    </main>
  );
}

export function PdfExtractorPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [imageData, setImageData] = useState('');

  useEffect(() => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  }, []);

  useEffect(() => {
    if (!file) return;
    let active = true;
    setError('');
    setSuccess('');
    setImageData('');
    setDocument(null);
    setBusy(true);
    file.arrayBuffer()
      .then((data) => pdfjsLib.getDocument({ data }).promise)
      .then((pdf) => {
        if (!active) return;
        setDocument(pdf);
        setPageCount(pdf.numPages);
        setPage(1);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to open the selected PDF.'))
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [file]);

  useEffect(() => {
    if (!document || !canvasRef.current || page < 1 || page > pageCount) return;
    let active = true;
    let task: RenderTask | undefined;
    setBusy(true);
    document.getPage(page)
      .then((pdfPage) => {
        if (!active || !canvasRef.current) return;
        const viewport = pdfPage.getViewport({ scale: 1.5 });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Unable to render the PDF page in this browser.');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        task = pdfPage.render({ canvasContext: context, viewport });
        return task.promise;
      })
      .then(() => {
        if (active && canvasRef.current) setImageData(canvasRef.current.toDataURL('image/png'));
      })
      .catch((reason: unknown) => {
        if (active && !(reason instanceof Error && reason.name === 'RenderingCancelledException')) {
          setError(reason instanceof Error ? reason.message : 'Unable to render this page.');
        }
      })
      .finally(() => { if (active) setBusy(false); });
    return () => {
      active = false;
      task?.cancel();
    };
  }, [document, page, pageCount]);

  function chooseFile(nextFile?: File) {
    if (!nextFile) return;
    if (nextFile.type !== 'application/pdf' && !nextFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file.');
      return;
    }
    setFile(nextFile);
    setError('');
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    chooseFile(event.target.files?.[0]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  }

  function onPageChange(value: string) {
    const number = Number(value);
    if (Number.isInteger(number) && number >= 1 && number <= pageCount) setPage(number);
  }

  return (
    <main className="tool-page pdf-tool-page">
      <section className="pdf-tool-container">
        <h1>📄 Extract PDF Page to Image</h1>
        <div className="pdf-instructions"><h2>📝 How to use:</h2><ol>
          <li>Upload the academic calendar PDF file</li>
          <li>Select the page number you want to extract</li>
          <li>Download the page as an image</li>
        </ol></div>
        <input ref={fileRef} type="file" accept="application/pdf,.pdf" onChange={onFileChange} hidden />
        <div className={`upload-area${dragging ? ' dragover' : ''}`} role="button" tabIndex={0}
          onClick={() => fileRef.current?.click()}
          onKeyDown={(event) => event.key === 'Enter' && fileRef.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}>
          <div className="upload-icon">📁</div>
          <p>{file ? file.name : 'Click to upload or drag and drop a PDF file'}</p>
        </div>
        {document && <div className="page-selector"><label htmlFor="pageNumber">Page number (1-{pageCount})</label>
          <input id="pageNumber" type="number" min="1" max={pageCount} value={page} onChange={(event) => onPageChange(event.target.value)} />
        </div>}
        {busy && <p className="tool-loading" role="status">Processing PDF…</p>}
        <div className="canvas-container" hidden={!document || busy}><canvas ref={canvasRef} /></div>
        {error && <p className="pdf-error" role="alert">{error}</p>}
        {success && <p className="pdf-success" role="status">{success}</p>}
        {imageData && <a className="pdf-download" href={imageData} download={`${file?.name.replace(/\.pdf$/i, '') || 'page'}-${page}.png`} onClick={() => setSuccess('Image downloaded successfully!')}>Download Image</a>}
      </section>
    </main>
  );
}
