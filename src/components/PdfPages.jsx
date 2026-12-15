import "./PdfPages.css";
import { useEffect, useRef, useState } from "react";

/**
 * Renders every page of a PDF to canvas with pdf.js, at the container's width.
 *
 * Why not an <iframe>: built-in PDF viewers differ wildly. Chrome lays pages
 * out oddly inside frames, Android Chrome shows a blank box, and iOS Safari
 * shows only the first page. pdf.js renders the same everywhere.
 *
 * pdf.js and its worker are imported on demand, so they only download when
 * someone actually opens the resume. Links inside the PDF stay clickable.
 */
export const PdfPages = ({ url, title, fallback }) => {
  const containerRef = useRef(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const container = containerRef.current;
    let cancelled = false;
    // pdf.js 6: destroy() lives on the loading task. It cancels a load still
    // in flight and frees a loaded document, so cleanup is one call either way.
    let task = null;

    const render = async () => {
      const [pdfjs, { default: workerUrl }] = await Promise.all([
        import("pdfjs-dist"),
        import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      ]);
      if (cancelled) {
        return;
      }
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

      // pdf.js 6 takes an options object; a bare URL string is rejected.
      task = pdfjs.getDocument({ url });
      const doc = await task.promise;
      // Sharp on high-density screens, capped so phones don't run out of memory.
      const density = Math.min(window.devicePixelRatio || 1, 2);
      // The dialog opens in the same commit; if it isn't laid out yet, assume
      // a typical width. CSS scales the canvas to fit either way.
      const width = container.clientWidth || 800;

      for (let number = 1; number <= doc.numPages; number += 1) {
        const page = await doc.getPage(number);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (width / base.width) * density });

        const sheet = document.createElement("div");
        sheet.className = "pdf-page";
        sheet.style.aspectRatio = `${base.width} / ${base.height}`;

        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `${title}, page ${number} of ${doc.numPages}`);
        sheet.append(canvas);

        // Clickable links, positioned in % of the page so they scale with it.
        const annotations = await page.getAnnotations();
        annotations
          .filter((note) => note.subtype === "Link" && note.url)
          .forEach((note) => {
            const [x1, y1, x2, y2] = note.rect;
            const link = document.createElement("a");
            link.className = "pdf-link";
            link.href = note.url;
            link.target = "_blank";
            link.rel = "noreferrer noopener";
            link.setAttribute("aria-label", note.url);
            link.style.left = `${(x1 / base.width) * 100}%`;
            link.style.top = `${((base.height - y2) / base.height) * 100}%`;
            link.style.width = `${((x2 - x1) / base.width) * 100}%`;
            link.style.height = `${((y2 - y1) / base.height) * 100}%`;
            sheet.append(link);
          });

        // Every await above is a point where cleanup may have run: check just
        // before touching the DOM, so a stale render never adds a page.
        if (cancelled) {
          return;
        }
        container.append(sheet);
        await page.render({ canvas, viewport }).promise;
        if (number === 1 && !cancelled) {
          setStatus("ready");
        }
      }
    };

    render().catch(() => {
      if (!cancelled) {
        setStatus("error");
      }
    });

    return () => {
      cancelled = true;
      task?.destroy();
      container.replaceChildren();
    };
  }, [url, title]);

  return (
    <div className="pdf-pages" aria-busy={status === "loading"}>
      {status === "loading" && (
        <p className="pdf-status" role="status">
          <span className="accent">$</span> rendering {title}
          <span className="caret" aria-hidden="true" />
        </p>
      )}
      {status === "error" && fallback}
      {/* pdf.js output goes here; React leaves this node's children alone. */}
      <div ref={containerRef} className="pdf-sheets" hidden={status === "error"} />
    </div>
  );
};
