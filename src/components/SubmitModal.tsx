import { useState, useEffect, useRef } from 'react';
import { ArrowUpRight, ShieldCheck, X } from 'lucide-react';
import { buildSubmitIssueUrl } from '../lib/calendar';

interface SubmitModalProps {
  open: boolean;
  onClose: () => void;
}

export function SubmitModal({ open, onClose }: SubmitModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [title, setTitle] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [category, setCategory] = useState('hackathon');
  const [mode, setMode] = useState('online');
  const [city, setCity] = useState('');
  const [url, setUrl] = useState('');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmFree, setConfirmFree] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !organizer.trim()) {
      setError('Enter the event title and organizer.');
      return;
    }
    if (!/^https:\/\//i.test(url.trim())) {
      setError('Enter an official https:// registration URL.');
      return;
    }
    if (!confirmFree) {
      setError('Only ₹0 free-entry opportunities can be submitted to ZeroFee.');
      return;
    }
    setError(null);
    const issueUrl = buildSubmitIssueUrl({
      title: title.trim(),
      organizer: organizer.trim(),
      category,
      mode,
      city: city.trim(),
      url: url.trim(),
      deadline,
      notes: notes.trim(),
    });
    window.open(issueUrl, '_blank', 'noopener,noreferrer');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-modal-title"
    >
      <div
        className="animate-overlay-in fixed inset-0 bg-black/55"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="submit-modal-title" className="text-[18px] font-bold text-[var(--ink)]">
              Submit a free opportunity
            </h2>
            <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
              Opens a pre-filled GitHub issue so we can verify and add it to ZeroFee.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3.5 text-[13px]">
          <div>
            <label htmlFor="sub-title" className="mb-1 block font-medium text-[var(--ink)]">
              Event title *
            </label>
            <input
              id="sub-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Smart Campus AI Hackathon 2027"
              className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--ink)] focus:border-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-org" className="mb-1 block font-medium text-[var(--ink)]">
                Organizer / College *
              </label>
              <input
                id="sub-org"
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="e.g. IIT Madras"
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--ink)] focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label htmlFor="sub-cat" className="mb-1 block font-medium text-[var(--ink)]">
                Category
              </label>
              <select
                id="sub-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[var(--ink)]"
              >
                <option value="hackathon">Hackathon</option>
                <option value="internship">Internship</option>
                <option value="quiz">Quiz</option>
                <option value="competition">Competition</option>
                <option value="fellowship">Fellowship / Scholarship</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-mode" className="mb-1 block font-medium text-[var(--ink)]">
                Mode
              </label>
              <select
                id="sub-mode"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[var(--ink)]"
              >
                <option value="online">Online / Remote</option>
                <option value="offline">In-person (India)</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label htmlFor="sub-city" className="mb-1 block font-medium text-[var(--ink)]">
                City (if offline/hybrid)
              </label>
              <input
                id="sub-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--ink)] focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sub-url" className="mb-1 block font-medium text-[var(--ink)]">
                Official registration URL *
              </label>
              <input
                id="sub-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--ink)] focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label htmlFor="sub-deadline" className="mb-1 block font-medium text-[var(--ink)]">
                Deadline
              </label>
              <input
                id="sub-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--ink)] focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sub-notes" className="mb-1 block font-medium text-[var(--ink)]">
              Prize / Stipend / Eligibility notes
            </label>
            <textarea
              id="sub-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional details…"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--ink)] focus:border-[var(--accent)]"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-[var(--free-soft)] px-3 py-2.5 text-[12px] font-medium text-[var(--free)]">
            <input
              type="checkbox"
              checked={confirmFree}
              onChange={(e) => setConfirmFree(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--free)]"
            />
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>I confirm student registration is ₹0 free (no entry fee or deposit).</span>
          </label>

          {error && (
            <p role="alert" className="text-[12px] font-medium text-[var(--danger)]">
              {error}
            </p>
          )}

          <div className="mt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="ui-transition h-9 rounded-lg bg-[var(--surface-muted)] px-4 font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ui-transition ui-press inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <span>Continue on GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
