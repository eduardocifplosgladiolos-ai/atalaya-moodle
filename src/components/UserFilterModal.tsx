import { useEffect, useState } from 'react';
import { X, Search, Users, CheckSquare, Square, GraduationCap } from 'lucide-react';

export interface UserCandidate {
  normalizedName: string;
  displayName: string;
  eventCount: number;
  inGrades: boolean;
  isLikelyTeacher: boolean;
}

interface UserFilterModalProps {
  isOpen: boolean;
  candidates: UserCandidate[];
  excludedNames: string[];
  hasGrades: boolean;
  onApplyExcluded: (excluded: string[]) => void;
  onClose: () => void;
}

export function UserFilterModal({
  isOpen,
  candidates,
  excludedNames,
  hasGrades,
  onApplyExcluded,
  onClose,
}: UserFilterModalProps) {
  const [search, setSearch] = useState('');
  const [draftExcluded, setDraftExcluded] = useState<Set<string>>(() => new Set(excludedNames));

  useEffect(() => {
    if (isOpen) {
      setDraftExcluded(new Set(excludedNames));
    }
  }, [isOpen, excludedNames]);

  if (!isOpen) return null;

  const filtered = candidates.filter((c) =>
    c.displayName.toLowerCase().includes(search.trim().toLowerCase())
  );

  const toggleUser = (norm: string) => {
    setDraftExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(norm)) next.delete(norm);
      else next.add(norm);
      return next;
    });
  };

  const selectAll = () => setDraftExcluded(new Set());
  const deselectAll = () => setDraftExcluded(new Set(candidates.map((c) => c.normalizedName)));
  const selectOnlyGrades = () => {
    const next = new Set<string>();
    for (const c of candidates) {
      if (!c.inGrades) next.add(c.normalizedName);
    }
    setDraftExcluded(next);
  };

  const activeCount = candidates.length - draftExcluded.size;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-50">Seleccionar usuarios a analizar</h2>
              <p className="text-xs text-slate-400">
                Marca solo el alumnado de este curso ({activeCount} de {candidates.length} activos)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-800 px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nombre..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={selectAll}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
            >
              Marcar todos
            </button>
            <button
              type="button"
              onClick={deselectAll}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
            >
              Desmarcar todos
            </button>
            {hasGrades && (
              <button
                type="button"
                onClick={selectOnlyGrades}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/25"
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Solo alumnado de Calificaciones</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          <div className="grid gap-1.5 sm:grid-cols-2">
            {filtered.map((c) => {
              const checked = !draftExcluded.has(c.normalizedName);
              return (
                <button
                  key={c.normalizedName}
                  type="button"
                  onClick={() => toggleUser(c.normalizedName)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                    checked
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-slate-100'
                      : 'border-slate-800 bg-slate-950/60 text-slate-500'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-600" />
                    )}
                    <span className="truncate font-medium">{c.displayName}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {c.isLikelyTeacher && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        Docente
                      </span>
                    )}
                    {hasGrades && c.inGrades && (
                      <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
                        Notas
                      </span>
                    )}
                    <span className="font-mono-num text-[11px] text-slate-400">{c.eventCount}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-800 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyExcluded(Array.from(draftExcluded));
              onClose();
            }}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Aplicar selección ({activeCount})
          </button>
        </div>
      </div>
    </div>
  );
}
