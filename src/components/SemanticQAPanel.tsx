import React, { useState } from 'react';
import { Search, MessageSquare, ImagePlus, ChevronDown, ChevronUp } from 'lucide-react';
import { SUGGESTED_JUDGE_QUESTIONS } from '../data/batshieldContent';

interface SearchMatch {
  sectionId: string;
  number: string;
  title: string;
  subtitle: string;
  score: number;
}

interface SemanticQAPanelProps {
  onJumpToSection: (sectionId: string) => void;
}

export const SemanticQAPanel: React.FC<SemanticQAPanelProps> = ({ onJumpToSection }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imageMimeType, setImageMimeType] = useState('image/png');
  const [imageName, setImageName] = useState('');
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [thoughtsSummary, setThoughtsSummary] = useState('');
  const [modelUsed, setModelUsed] = useState('');
  const [showThoughts, setShowThoughts] = useState(false);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');
  const [requiresPaidKey, setRequiresPaidKey] = useState(false);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setSearchError('Please choose an image smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      if (commaIdx !== -1) {
        setImageBase64(result.slice(commaIdx + 1));
        setImageMimeType(file.type || 'image/png');
        setImageName(file.name);
        setSearchError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const runSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() && !imageBase64) {
      setSearchError('Enter a topic or upload a reference image to search.');
      return;
    }
    setSearching(true);
    setSearchError('');
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchQuery.trim(),
          imageBase64: imageBase64 || undefined,
          imageMimeType: imageBase64 ? imageMimeType : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Semantic search failed.');
      }
      setMatches(data.matches || []);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Semantic search failed.');
    } finally {
      setSearching(false);
    }
  };

  const submitQuestion = async (promptText: string, useStandardModel = false) => {
    const trimmed = promptText.trim();
    if (!trimmed) {
      setAskError('Please enter a question for the exhibit explainer.');
      return;
    }
    setAsking(true);
    setAskError('');
    setRequiresPaidKey(false);
    setQuestion(trimmed);

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, useStandardModel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRequiresPaidKey(Boolean(data.requiresPaidKey));
        throw new Error(data.error || 'Failed to generate answer.');
      }
      setAnswer(data.answer || '');
      setThoughtsSummary(data.thoughtsSummary || '');
      setModelUsed(data.modelUsed || '');
    } catch (err) {
      setAskError(err instanceof Error ? err.message : 'Failed to generate answer.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-6 py-10 space-y-10">
      {/* 1. Semantic & Multimodal Search */}
      <div className="bg-[#111622] border border-slate-800 rounded-xl p-6 md:p-8 space-y-5">
        <div className="space-y-1">
          <div className="text-xs font-mono text-sky-400">
            Semantic &amp; Multimodal Matching · Cosine Similarity
          </div>
          <h2 className="text-xl font-semibold text-slate-100">
            Find Exhibit Sections by Meaning or Hardware Photo
          </h2>
          <p className="text-sm text-slate-300">
            Search the B.A.T.S.H.I.E.L.D. safety architecture using natural language or an uploaded hardware photo.
          </p>
        </div>

        <form onSubmit={runSemanticSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <label htmlFor="semantic-search-input" className="sr-only">
              Semantic search query
            </label>
            <input
              id="semantic-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. protection when drivers are asleep or relay sticks"
              className="w-full px-4 py-2.5 bg-[#0B0F17] border border-slate-700 rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </div>

          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#182234] border border-slate-700 rounded-lg text-xs font-medium text-slate-200 hover:bg-[#1E2A40] cursor-pointer whitespace-nowrap shrink-0">
            <ImagePlus className="w-4 h-4 text-sky-400" />
            <span>{imageName ? 'Image Attached' : 'Match Image'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="sr-only"
            />
          </label>

          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-sky-500 text-slate-950 font-medium text-xs rounded-lg hover:bg-sky-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>{searching ? 'Matching...' : 'Semantic Search'}</span>
          </button>
        </form>

        {imageName && (
          <div className="flex items-center justify-between text-xs text-slate-300 bg-[#0B0F17] border border-slate-800 px-3 py-2 rounded-lg">
            <span className="truncate">Attached visual query: {imageName}</span>
            <button
              type="button"
              onClick={() => {
                setImageBase64('');
                setImageName('');
              }}
              className="text-amber-400 hover:text-amber-300 ml-3 shrink-0"
            >
              Remove
            </button>
          </div>
        )}

        {searchError && (
          <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800/70 rounded-lg px-4 py-3">
            {searchError}
          </div>
        )}

        {matches.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {matches.map((m) => (
              <div
                key={m.sectionId}
                className="bg-[#0B0F17] border border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-amber-400">Section {m.number}</span>
                    <span className="text-sky-400">Similarity {(m.score * 100).toFixed(1)}%</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-100">{m.title}</h3>
                  <p className="text-xs text-slate-400">{m.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onJumpToSection(m.sectionId)}
                  className="self-start text-xs font-medium text-sky-400 hover:text-sky-300 underline underline-offset-4"
                >
                  Read Full Section
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. High-Thinking Science Fair Judge Q&A */}
      <div className="bg-[#111622] border border-slate-800 rounded-xl p-6 md:p-8 space-y-5">
        <div className="space-y-1">
          <div className="text-xs font-mono text-amber-400">
            Deep Reasoning Explainer · Privacy Boundary Enforced
          </div>
          <h2 className="text-xl font-semibold text-slate-100">
            Ask a Science Fair Engineering Question
          </h2>
          <p className="text-sm text-slate-300">
            Explore hardware redundancy, multi-signal sensing, and overnight safety impact. Proprietary software thresholds and internal decision code remain private.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SUGGESTED_JUDGE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => submitQuestion(q, false)}
              className="text-left text-xs px-3 py-2 bg-[#171E2E] border border-slate-700/80 rounded-lg text-slate-200 hover:border-amber-500/60 hover:text-white transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(question, false);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <label htmlFor="judge-question-input" className="sr-only">
            Engineering question
          </label>
          <input
            id="judge-question-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask why the 60°C bi-metallic switch sits in series with the active relay..."
            className="flex-1 px-4 py-2.5 bg-[#0B0F17] border border-slate-700 rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={asking}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-amber-500 text-slate-950 font-medium text-xs rounded-lg hover:bg-amber-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-4 h-4" />
            <span>{asking ? 'Reasoning...' : 'Ask Explainer'}</span>
          </button>
        </form>

        {askError && (
          <div className="bg-rose-950/50 border border-rose-800/70 rounded-lg p-4 space-y-3">
            <div className="text-xs text-rose-200 leading-relaxed">{askError}</div>
            {requiresPaidKey && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-slate-300">
                  Deep reasoning with Gemini 4 Carbon uses a paid API key in Settings &gt; Secrets.
                </span>
                <button
                  type="button"
                  onClick={() => submitQuestion(question, true)}
                  className="px-3 py-1.5 text-xs font-medium bg-amber-500 text-slate-950 rounded-md hover:bg-amber-400 transition-colors"
                >
                  Retry with Standard High-Thinking Model
                </button>
              </div>
            )}
          </div>
        )}

        {answer && (
          <div className="bg-[#0B0F17] border border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-slate-800 pb-2">
              <span>Explainer Response</span>
              {modelUsed && <span>Model: {modelUsed}</span>}
            </div>
            <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
              {answer}
            </div>

            {thoughtsSummary && (
              <div className="pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowThoughts((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-400 hover:text-amber-300"
                >
                  {showThoughts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <span>{showThoughts ? 'Hide Reasoning Summary' : 'View Reasoning Summary'}</span>
                </button>
                {showThoughts && (
                  <p className="mt-3 text-xs font-mono text-slate-400 whitespace-pre-line leading-relaxed bg-[#111622] p-3 rounded border border-slate-800">
                    {thoughtsSummary}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
