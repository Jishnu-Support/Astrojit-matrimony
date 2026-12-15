import React from 'react';
import { Award, CheckCircle2, ShieldAlert, Sparkles, Compass, AlertTriangle } from 'lucide-react';
import {
  getDetailedYoga6L,
  getDetailedObstacle6L,
  getGuidanceYogaUi6L,
} from '../data/guidanceYogaObstacleI18n';

export function DetailedYogasSection({
  mode = 'career', // 'career' | 'business' | 'education'
  yogaSpecs = [],  // [{ key, vars }]
  lang = 'en',
  accent = 'amber', // 'amber' | 'indigo'
}) {
  const ui = getGuidanceYogaUi6L(lang);
  const items = yogaSpecs
    .map((spec) => getDetailedYoga6L(spec.key, spec.vars || {}, lang))
    .filter(Boolean);

  const iconColor = accent === 'indigo' ? 'text-indigo-600' : 'text-amber-600';

  return (
    <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
      <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
        <Award className={`w-4 h-4 ${iconColor}`} />
        <span>{ui.sectionTitleYoga(mode)}</span>
      </h4>
      {items.length === 0 ? (
        <p className="text-xs text-slate-600 dark:text-stone-400 leading-relaxed">
          {ui.emptyYoga(mode)}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((y, idx) => (
            <div
              key={`${y.key}-${idx}`}
              className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 space-y-2"
            >
              <div className="font-black text-xs text-emerald-950 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{y.name}</span>
              </div>
              <div className="space-y-1.5 text-[11px] leading-relaxed">
                <div className="p-2 rounded-lg bg-white/80 dark:bg-stone-900/60 border border-emerald-100 dark:border-emerald-900/40">
                  <span className="text-[9.5px] font-black uppercase tracking-wide text-emerald-800 dark:text-emerald-400 flex items-center gap-1 mb-0.5">
                    <Compass className="w-3 h-3" /> {ui.formationLabel}
                  </span>
                  <p className="text-slate-700 dark:text-stone-300">{y.formation}</p>
                </div>
                <div className="p-2 rounded-lg bg-emerald-100/40 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40">
                  <span className="text-[9.5px] font-black uppercase tracking-wide text-amber-800 dark:text-amber-300 flex items-center gap-1 mb-0.5">
                    <Sparkles className="w-3 h-3" /> {ui.impactLabel}
                  </span>
                  <p className="text-slate-800 dark:text-stone-200">{y.impact}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DetailedObstaclesCard({
  mode = 'career', // 'career' | 'business' | 'education'
  obstacleSpecs = [], // [{ key, vars }]
  lang = 'en',
}) {
  const ui = getGuidanceYogaUi6L(lang);
  const items = obstacleSpecs
    .map((spec) => getDetailedObstacle6L(spec.key, spec.vars || {}, lang))
    .filter(Boolean);

  return (
    <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-2xl p-4 space-y-3 shadow-xs">
      <h4 className="font-black text-sm text-rose-900 dark:text-rose-300 flex items-center gap-2 border-b border-rose-100 dark:border-rose-900/40 pb-2">
        <ShieldAlert className="w-4 h-4 text-rose-600" />
        <span>{ui.sectionTitleObstacle(mode)}</span>
      </h4>
      <div className="space-y-2.5">
        {items.map((ob, idx) => {
          const isClear = ob.key.endsWith('_clear');
          return (
            <div
              key={`${ob.key}-${idx}`}
              className={`p-3 rounded-xl border space-y-1.5 text-[11px] leading-relaxed ${
                isClear
                  ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                  : 'bg-rose-50/50 dark:bg-rose-950/15 border-rose-200/80 dark:border-rose-900/50'
              }`}
            >
              <div className={`font-black text-xs flex items-center gap-1.5 ${isClear ? 'text-emerald-900 dark:text-emerald-300' : 'text-rose-950 dark:text-rose-200'}`}>
                {isClear ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                )}
                <span>{ob.title}</span>
              </div>
              <div className="space-y-1 text-slate-700 dark:text-stone-300">
                <div>
                  <strong className={isClear ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300'}>
                    {ui.rootCauseLabel}:
                  </strong>{' '}
                  {ob.cause}
                </div>
                <div>
                  <strong className="text-slate-900 dark:text-stone-100">
                    {ui.precautionLabel}:
                  </strong>{' '}
                  {ob.precaution}
                </div>
                <div>
                  <strong className="text-amber-800 dark:text-amber-300">
                    {ui.remedyLabel}:
                  </strong>{' '}
                  {ob.remedy}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
