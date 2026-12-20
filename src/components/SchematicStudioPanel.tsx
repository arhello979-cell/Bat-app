import React, { useEffect, useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { Eye, EyeOff, ArrowUp, ArrowDown, Download, RotateCcw, Save } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/client';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import { validateSavedDiagramInput } from '../utils/firestoreValidation';
import {
  DEFAULT_BATSHIELD_SVG,
  extractTopLevelGroups,
  recolorSvgLayer,
  reorderSvgLayer,
  setLayerVisibility,
  updateSvgTextContent,
} from '../utils/svgLayers';

interface SchematicStudioPanelProps {
  user: User | null;
  authReady: boolean;
}

interface SavedDiagramDoc {
  id: string;
  title: string;
  prompt: string;
  svgContent: string;
}

export const SchematicStudioPanel: React.FC<SchematicStudioPanelProps> = ({ user, authReady }) => {
  const [svgRaw, setSvgRaw] = useState(DEFAULT_BATSHIELD_SVG);
  const [diagramTitle, setDiagramTitle] = useState('B.A.T.S.H.I.E.L.D. Dual-Tier Architecture');
  const [promptInput, setPromptInput] = useState(
    'Two-tier overnight charging schematic showing Toto battery, 4 sensors with pull-up resistors, active relay, and 60C bi-metallic thermal switch',
  );
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [savedDiagrams, setSavedDiagrams] = useState<SavedDiagramDoc[]>([]);

  const sanitizedSvg = useMemo(
    () => DOMPurify.sanitize(svgRaw, { USE_PROFILES: { svg: true } }),
    [svgRaw],
  );

  const parsed = useMemo(() => extractTopLevelGroups(sanitizedSvg), [sanitizedSvg]);

  useEffect(() => {
    if (!authReady || !user) {
      setSavedDiagrams([]);
      return;
    }
    const q = query(
      collection(db, 'savedDiagrams'),
      where('ownerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(20),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs: SavedDiagramDoc[] = snap.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title || 'Untitled Schematic'),
          prompt: String(d.data().prompt || ''),
          svgContent: String(d.data().svgContent || ''),
        }));
        setSavedDiagrams(docs);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'savedDiagrams');
      },
    );
    return unsub;
  }, [authReady, user]);

  const handleGenerateLayeredSvg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim()) return;
    setGenerating(true);
    setGenError('');
    try {
      const res = await fetch('/api/diagrams/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Layered SVG generation failed.');
      }
      if (data.svg) {
        const clean = DOMPurify.sanitize(String(data.svg), { USE_PROFILES: { svg: true } });
        setSvgRaw(clean);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SVG generation failed.';
      setGenError(
        `${msg} You can add a paid API key in Settings > Secrets for Nano Banana 3 generation, or edit the built-in multi-layer B.A.T.S.H.I.E.L.D. schematic below.`,
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([sanitizedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${diagramTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'batshield-schematic'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToFirestore = async () => {
    if (!user) {
      setSaveMessage('Sign in with Google above to save schematics.');
      return;
    }
    const validation = validateSavedDiagramInput({
      title: diagramTitle,
      prompt: promptInput,
      svgContent: sanitizedSvg,
    });
    if (!validation.valid || !validation.sanitized) {
      setSaveMessage(validation.error || 'Invalid schematic payload.');
      return;
    }
    try {
      await addDoc(collection(db, 'savedDiagrams'), {
        ownerId: user.uid,
        title: validation.sanitized.title,
        prompt: validation.sanitized.prompt,
        svgContent: validation.sanitized.svgContent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSaveMessage('Saved schematic to your Firebase workspace.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'savedDiagrams');
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-10 space-y-6">
      <div className="bg-[#111622] border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-amber-400">
              Editable Layer Studio · Sanitized Vector Schematic
            </div>
            <h2 className="text-xl font-semibold text-slate-100">
              Custom Science Fair Board Diagram Editor
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSvgRaw(DEFAULT_BATSHIELD_SVG)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#182234] border border-slate-700 text-slate-200 rounded-lg hover:bg-[#1E2A40] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Schematic</span>
            </button>
            <button
              type="button"
              onClick={handleSaveToFirestore}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#182234] border border-slate-700 text-sky-300 rounded-lg hover:bg-[#1E2A40] whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Diagram</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export .svg</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleGenerateLayeredSvg} className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="diagram-prompt-input" className="sr-only">
            Layered SVG prompt
          </label>
          <input
            id="diagram-prompt-input"
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Describe a layered B.A.T.S.H.I.E.L.D. schematic to generate..."
            className="flex-1 px-4 py-2.5 bg-[#0B0F17] border border-slate-700 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={generating}
            className="px-5 py-2.5 text-xs font-medium bg-sky-500 text-slate-950 rounded-lg hover:bg-sky-400 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {generating ? 'Generating Layers...' : 'Generate with Nano Banana 3'}
          </button>
        </form>

        {genError && (
          <div className="text-xs text-amber-200 bg-amber-950/40 border border-amber-800/60 rounded-lg px-4 py-3">
            {genError}
          </div>
        )}
        {saveMessage && (
          <div className="text-xs text-sky-200 bg-sky-950/40 border border-sky-800/60 rounded-lg px-4 py-2.5">
            {saveMessage}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SVG Canvas Preview */}
        <div className="lg:col-span-7 bg-[#090D14] border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="diagram-title-input" className="text-xs text-slate-400 shrink-0">
              Diagram Title
            </label>
            <input
              id="diagram-title-input"
              type="text"
              value={diagramTitle}
              onChange={(e) => setDiagramTitle(e.target.value)}
              className="flex-1 px-3 py-1.5 bg-[#111622] border border-slate-700 rounded text-xs text-slate-100"
            />
          </div>

          <div
            data-testid="svg-preview-canvas"
            className="w-full overflow-hidden rounded-lg border border-slate-800 bg-[#0B0F17] [&_svg]:w-full [&_svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
          />
        </div>

        {/* Layer Stack & Text Copy Controls */}
        <div className="lg:col-span-5 bg-[#111622] border border-slate-800 rounded-xl p-5 space-y-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">
              SVG Layer Stack ({parsed.layers.length})
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {parsed.layers.map((layer, index) => (
                <div
                  key={layer.id}
                  className="flex items-center justify-between gap-2 bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="color"
                      aria-label={`Color for ${layer.label}`}
                      value={layer.primaryColor}
                      onChange={(e) =>
                        setSvgRaw((prev) =>
                          recolorSvgLayer(prev, layer.id, layer.primaryColor, e.target.value),
                        )
                      }
                      className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer shrink-0"
                    />
                    <span className="text-xs text-slate-200 truncate">{layer.label}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Move ${layer.label} up`}
                      disabled={index === 0}
                      onClick={() => setSvgRaw((prev) => reorderSvgLayer(prev, layer.id, 'up'))}
                      className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${layer.label} down`}
                      disabled={index === parsed.layers.length - 1}
                      onClick={() => setSvgRaw((prev) => reorderSvgLayer(prev, layer.id, 'down'))}
                      className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Toggle visibility for ${layer.label}`}
                      onClick={() =>
                        setSvgRaw((prev) => setLayerVisibility(prev, layer.id, !layer.visible))
                      }
                      className="p-1.5 text-slate-300 hover:text-amber-400"
                    >
                      {layer.visible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-slate-100">
              Live Text Labels ({parsed.texts.length})
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {parsed.texts.map((item) => (
                <div key={item.index} className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-500 w-5 shrink-0">
                    {item.index + 1}.
                  </span>
                  <input
                    type="text"
                    aria-label={`SVG label ${item.index + 1}`}
                    value={item.text}
                    onChange={(e) =>
                      setSvgRaw((prev) => updateSvgTextContent(prev, item.index, e.target.value))
                    }
                    className="flex-1 px-2.5 py-1.5 bg-[#0B0F17] border border-slate-800 rounded text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                </div>
              ))}
            </div>
          </div>

          {savedDiagrams.length > 0 && (
            <div className="space-y-2 pt-4 border-t border-slate-800">
              <h3 className="text-xs font-mono text-slate-400">Saved Workspace Diagrams</h3>
              <div className="space-y-1.5">
                {savedDiagrams.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setDiagramTitle(d.title);
                      setPromptInput(d.prompt);
                      setSvgRaw(DOMPurify.sanitize(d.svgContent, { USE_PROFILES: { svg: true } }));
                    }}
                    className="w-full text-left px-3 py-2 text-xs bg-[#0B0F17] border border-slate-800 rounded hover:border-sky-500/60 text-slate-200 truncate"
                  >
                    {d.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
