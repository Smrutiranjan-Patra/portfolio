import "./ResumeDialog.css";
import { useEffect, useRef } from "react";
import { FiDownload, FiExternalLink, FiX } from "react-icons/fi";
import { portfolio } from "../data/portfolio";
import { PdfPages } from "./PdfPages";

const FILE_NAME = "Smrutiranjan_Patra_Resume.pdf";

/**
 * The resume in a native <dialog>: the browser handles the focus trap, Escape
 * to close, the backdrop, and returning focus to whatever opened it. The PDF
 * itself is drawn by pdf.js (see PdfPages), so it looks the same everywhere.
 */
export const ResumeDialog = ({ open, onClose }) => {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const fallback = (
    <div className="resume-fallback">
      <p className="muted">Couldn&apos;t display the resume here. Open it in a new tab or download a copy.</p>
      <div className="resume-fallback-actions">
        <a className="btn btn-primary" href={portfolio.resumeUrl} target="_blank" rel="noreferrer noopener">
          <FiExternalLink aria-hidden="true" />
          open in new tab
        </a>
        <a className="btn btn-ghost" href={portfolio.resumeUrl} download={FILE_NAME}>
          <FiDownload aria-hidden="true" />
          download
        </a>
      </div>
    </div>
  );

  return (
    <dialog
      ref={ref}
      className="resume-dialog term glass"
      aria-labelledby="resume-dialog-title"
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> itself.
      onClick={(event) => event.target === ref.current && onClose()}
    >
      <div className="term-bar">
        <span className="term-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <h2 id="resume-dialog-title" className="term-title">
          less resume.pdf
        </h2>
        <span className="term-actions">
          <a className="btn btn-primary resume-dl" href={portfolio.resumeUrl} download={FILE_NAME}>
            <FiDownload aria-hidden="true" />
            download
          </a>
          <button type="button" className="resume-close" onClick={onClose} aria-label="Close resume">
            <FiX aria-hidden="true" />
          </button>
        </span>
      </div>

      {open && <PdfPages url={portfolio.resumeUrl} title="resume.pdf" fallback={fallback} />}
    </dialog>
  );
};
