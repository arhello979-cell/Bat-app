import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { Trash2, BookmarkPlus, LogIn, LogOut } from 'lucide-react';
import { EXHIBIT_SECTIONS } from '../data/batshieldContent';
import { db, signInWithGoogle, signOutUser } from '../firebase/client';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import {
  validateJudgeNoteInput,
  validateSimulationPresetInput,
} from '../utils/firestoreValidation';
import type { FaultType, RigType } from '../utils/simulation';

interface JudgeNotesPanelProps {
  user: User | null;
  authReady: boolean;
  currentRigType: RigType;
  currentAmbientTempC: number;
  currentFault: FaultType;
  currentExploded: number;
  onApplyPreset: (preset: {
    rigType: RigType;
    ambientTempC: number;
    faultInjection: FaultType;
    explodedAmount: number;
  }) => void;
}

interface JudgeNoteRecord {
  id: string;
  sectionId: string;
  title: string;
  comment: string;
  rating: number;
}

interface SimulationPresetRecord {
  id: string;
  label: string;
  rigType: RigType;
  ambientTempC: number;
  faultInjection: FaultType;
  explodedAmount: number;
}

export const JudgeNotesPanel: React.FC<JudgeNotesPanelProps> = ({
  user,
  authReady,
  currentRigType,
  currentAmbientTempC,
  currentFault,
  currentExploded,
  onApplyPreset,
}) => {
  const [notes, setNotes] = useState<JudgeNoteRecord[]>([]);
  const [presets, setPresets] = useState<SimulationPresetRecord[]>([]);
  const [sectionId, setSectionId] = useState('failsafe');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(5);
  const [presetLabel, setPresetLabel] = useState('');
  const [formError, setFormError] = useState('');
  const [presetError, setPresetError] = useState('');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!authReady || !user) {
      setNotes([]);
      setPresets([]);
      return;
    }

    const notesQuery = query(
      collection(db, 'judgeNotes'),
      where('ownerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const unsubNotes = onSnapshot(
      notesQuery,
      (snap) => {
        setNotes(
          snap.docs.map((d) => ({
            id: d.id,
            sectionId: String(d.data().sectionId || ''),
            title: String(d.data().title || ''),
            comment: String(d.data().comment || ''),
            rating: Number(d.data().rating || 5),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'judgeNotes'),
    );

    const presetsQuery = query(
      collection(db, 'simulationPresets'),
      where('ownerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(25),
    );
    const unsubPresets = onSnapshot(
      presetsQuery,
      (snap) => {
        setPresets(
          snap.docs.map((d) => ({
            id: d.id,
            label: String(d.data().label || ''),
            rigType: (d.data().rigType === 'inverter' ? 'inverter' : 'toto') as RigType,
            ambientTempC: Number(d.data().ambientTempC || 28),
            faultInjection: (d.data().faultInjection || 'nominal') as FaultType,
            explodedAmount: Number(d.data().explodedAmount || 0),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'simulationPresets'),
    );

    return () => {
      unsubNotes();
      unsubPresets();
    };
  }, [authReady, user]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const validation = validateJudgeNoteInput({ sectionId, title, comment, rating });
    if (!validation.valid || !validation.sanitized) {
      setFormError(validation.error || 'Invalid note.');
      return;
    }
    setFormError('');
    try {
      await addDoc(collection(db, 'judgeNotes'), {
        ownerId: user.uid,
        authorName: (user.displayName || user.email || 'Judge').slice(0, 80),
        sectionId: validation.sanitized.sectionId,
        title: validation.sanitized.title,
        comment: validation.sanitized.comment,
        rating: validation.sanitized.rating,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setComment('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'judgeNotes');
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'judgeNotes', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `judgeNotes/${id}`);
    }
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const validation = validateSimulationPresetInput({
      label: presetLabel,
      rigType: currentRigType,
      ambientTempC: currentAmbientTempC,
      faultInjection: currentFault,
      explodedAmount: currentExploded,
    });
    if (!validation.valid || !validation.sanitized) {
      setPresetError(validation.error || 'Invalid preset.');
      return;
    }
    setPresetError('');
    try {
      await addDoc(collection(db, 'simulationPresets'), {
        ownerId: user.uid,
        ...validation.sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setPresetLabel('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'simulationPresets');
    }
  };

  const handleDeletePreset = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'simulationPresets', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `simulationPresets/${id}`);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <div className="bg-[#111622] border border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-amber-400">
            Firebase Cloud Persistence · Private Workspace
          </div>
          <h2 className="text-xl font-semibold text-slate-100">
            Science Fair Judge Notes &amp; 3D Test Presets
          </h2>
          <p className="text-sm text-slate-300">
            Sign in with Google to record evaluation feedback and save 3D charging hazard scenarios across visits.
          </p>
        </div>

        {user ? (
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-slate-300 truncate max-w-[180px]">
              {user.displayName || user.email}
            </span>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#182234] border border-slate-700 text-slate-200 rounded-lg hover:bg-[#1E2A40] whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        )}
      </div>

      {authError && (
        <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/70 rounded-lg px-4 py-3">
          {authError}
        </div>
      )}

      {user && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Judge Evaluation Notes */}
          <div className="lg:col-span-7 bg-[#111622] border border-slate-800 rounded-xl p-6 space-y-5">
            <h3 className="text-base font-semibold text-slate-100">Add Evaluation Note</h3>
            <form onSubmit={handleAddNote} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="note-section" className="block text-xs text-slate-400 mb-1">
                    Exhibit Section
                  </label>
                  <select
                    id="note-section"
                    value={sectionId}
                    onChange={(e) => setSectionId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0B0F17] border border-slate-700 rounded-lg text-xs text-slate-100"
                  >
                    {EXHIBIT_SECTIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.number}. {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="note-rating" className="block text-xs text-slate-400 mb-1">
                    Clarity Score (1–5)
                  </label>
                  <select
                    id="note-rating"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#0B0F17] border border-slate-700 rounded-lg text-xs text-slate-100"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} / 5
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="note-title" className="block text-xs text-slate-400 mb-1">
                  Note Headline
                </label>
                <input
                  id="note-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Clear two-tier 60°C thermal redundancy"
                  className="w-full px-3 py-2 bg-[#0B0F17] border border-slate-700 rounded-lg text-sm text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="note-comment" className="block text-xs text-slate-400 mb-1">
                  Observation
                </label>
                <textarea
                  id="note-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Record judge feedback or showcase improvement notes..."
                  className="w-full px-3 py-2 bg-[#0B0F17] border border-slate-700 rounded-lg text-sm text-slate-100"
                />
              </div>

              {formError && <p className="text-xs text-rose-400">{formError}</p>}

              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400"
              >
                Save Judge Note
              </button>
            </form>

            <div className="pt-4 border-t border-slate-800 space-y-3">
              <h4 className="text-xs font-mono text-slate-400">
                Saved Notes ({notes.length})
              </h4>
              {notes.length === 0 ? (
                <p className="text-xs text-slate-500">No saved judge notes yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {notes.map((n) => (
                    <div
                      key={n.id}
                      className="bg-[#0B0F17] border border-slate-800 rounded-lg p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                          <span className="text-amber-400">Score {n.rating}/5</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{n.sectionId}</span>
                        </div>
                        <div className="text-sm font-medium text-slate-100">{n.title}</div>
                        <p className="text-xs text-slate-300 leading-relaxed">{n.comment}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete note ${n.title}`}
                        onClick={() => handleDeleteNote(n.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 3D Simulation Presets */}
          <div className="lg:col-span-5 bg-[#111622] border border-slate-800 rounded-xl p-6 space-y-5">
            <h3 className="text-base font-semibold text-slate-100">3D Simulation Presets</h3>
            <p className="text-xs text-slate-400">
              Current rig: <span className="font-mono text-slate-200">{currentRigType}</span> ·{' '}
              <span className="font-mono text-slate-200">{currentAmbientTempC}°C</span> ·{' '}
              <span className="font-mono text-slate-200">{currentFault}</span>
            </p>
            <form onSubmit={handleSavePreset} className="flex gap-2">
              <label htmlFor="preset-label-input" className="sr-only">
                Preset name
              </label>
              <input
                id="preset-label-input"
                type="text"
                value={presetLabel}
                onChange={(e) => setPresetLabel(e.target.value)}
                placeholder="e.g. Summer Garage 60°C Test"
                className="flex-1 px-3 py-2 bg-[#0B0F17] border border-slate-700 rounded-lg text-xs text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-sky-500 text-slate-950 rounded-lg hover:bg-sky-400 shrink-0"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </form>
            {presetError && <p className="text-xs text-rose-400">{presetError}</p>}

            <div className="space-y-2 pt-2 border-t border-slate-800">
              {presets.length === 0 ? (
                <p className="text-xs text-slate-500">No saved simulation presets yet.</p>
              ) : (
                presets.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onApplyPreset({
                          rigType: p.rigType,
                          ambientTempC: p.ambientTempC,
                          faultInjection: p.faultInjection,
                          explodedAmount: p.explodedAmount,
                        })
                      }
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-xs font-medium text-slate-100 truncate">{p.label}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {p.rigType} · {p.ambientTempC}°C · {p.faultInjection}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete preset ${p.label}`}
                      onClick={() => handleDeletePreset(p.id)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
