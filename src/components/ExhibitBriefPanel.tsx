import React, { useState } from 'react';
import { EXHIBIT_SECTIONS } from '../data/batshieldContent';
import type { HotspotId } from '../scene/models';

interface ExhibitBriefPanelProps {
  highlightedSectionId: string | null;
  onInspect3D: (hotspotId: HotspotId) => void;
}

export const ExhibitBriefPanel: React.FC<ExhibitBriefPanelProps> = ({
  highlightedSectionId,
  onInspect3D,
}) => {
  const [partFilter, setPartFilter] = useState<'all' | 'architecture' | 'advantages'>('all');

  const visibleSections = EXHIBIT_SECTIONS.filter((s) =>
    partFilter === 'all' ? true : s.part === partFilter,
  );

  return (
    <section className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-800 pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-mono text-amber-400 tracking-wide">
            Science Fair Exhibit Brief · Hardware Safety &amp; Impact
          </div>
          <h2 className="text-2xl md:text-3xl font-semibold text-slate-100">
            How B.A.T.S.H.I.E.L.D. Solves Overnight Charging Risks
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Built for Indian Toto e-rickshaws and home backup inverters, turning unattended overnight charging into a multi-signal, dual-tier guarded process while keeping proprietary software thresholds private.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#121824] border border-slate-800 rounded-lg self-start shrink-0">
          <button
            type="button"
            onClick={() => setPartFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              partFilter === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            All (9)
          </button>
          <button
            type="button"
            onClick={() => setPartFilter('architecture')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              partFilter === 'architecture'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Safety Architecture
          </button>
          <button
            type="button"
            onClick={() => setPartFilter('advantages')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              partFilter === 'advantages'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Practical Advantages
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {visibleSections.map((section) => {
          const isHighlighted = highlightedSectionId === section.id;
          return (
            <article
              key={section.id}
              id={`section-${section.id}`}
              className={`rounded-xl border p-6 md:p-8 transition-colors ${
                isHighlighted
                  ? 'bg-[#151E2E] border-amber-500/70'
                  : 'bg-[#111622] border-slate-800'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-slate-800/80">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono">
                    <span className="text-amber-400 font-semibold">{section.number}</span>
                    <span aria-hidden="true">/</span>
                    <span>{section.partLabel}</span>
                  </div>
                  <h3 className="text-xl font-semibold text-slate-100">{section.title}</h3>
                  <p className="text-sm text-slate-300">{section.subtitle}</p>
                </div>

                {section.hotspotId && (
                  <button
                    type="button"
                    onClick={() => onInspect3D(section.hotspotId!)}
                    className="px-4 py-2 text-xs font-medium bg-[#182234] text-sky-300 border border-slate-700 rounded-lg hover:bg-[#1E2A40] hover:text-sky-200 transition-colors whitespace-nowrap shrink-0 self-start"
                  >
                    Inspect in 3D
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-b border-slate-800/60">
                {section.keyMetrics.map((metric) => (
                  <div key={metric.label} className="space-y-0.5">
                    <div className="text-xs text-slate-400">{metric.label}</div>
                    <div className="text-sm font-mono font-medium text-slate-100">
                      {metric.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-5 space-y-3 text-[15px] text-slate-300 leading-relaxed max-w-[75ch]">
                {section.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
