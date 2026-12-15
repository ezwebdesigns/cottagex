type ProvinceSilhouetteProps = {
  code: string;
  className?: string;
};

const SILHOUETTE_PATHS: Record<string, string[]> = {
  ontario: [
    'M16,42 L26,26 L44,24 L58,34 L70,40 L74,56 L92,66 L104,70 L98,76 L82,80 L76,88 L64,92 L62,80 L54,72 L46,66 L36,64 L22,58 Z',
  ],
  quebec: [
    'M44,12 L62,10 L76,18 L86,28 L98,32 L104,42 L94,48 L96,58 L84,64 L76,72 L64,84 L50,88 L38,84 L36,72 L30,56 L36,42 L34,26 Z',
  ],
  'british-columbia': [
    'M32,14 L60,18 L66,40 L78,60 L88,82 L70,86 L54,84 L46,74 L38,60 L34,42 L28,28 Z',
    'M28,64 L36,70 L42,84 L34,86 L26,74 Z',
  ],
  alberta: [
    'M44,10 L76,10 L76,88 L58,88 L50,74 L42,56 L38,34 Z',
  ],
  'new-brunswick': [
    'M28,24 L62,18 L80,26 L86,44 L94,58 L76,66 L62,78 L42,82 L30,70 L24,48 Z',
  ],
  'nova-scotia': [
    'M18,74 L36,64 L54,54 L68,46 L82,36 L88,24 L102,16 L106,26 L94,40 L78,56 L58,68 L36,80 L22,84 Z',
  ],
  pei: [
    'M16,58 C26,52 38,56 48,50 C58,44 70,48 82,42 C92,38 100,44 106,50 C96,56 84,60 72,62 C58,64 46,68 32,68 C22,68 18,64 16,58 Z',
  ],
  manitoba: [
    'M36,10 L68,10 L86,24 L82,38 L72,48 L72,88 L36,88 Z',
  ],
  saskatchewan: [
    'M38,10 L82,10 L84,88 L36,88 Z',
  ],
};

function normalizeSilhouetteKey(code: string): string {
  const c = (code || '').toLowerCase().trim();
  if (c === 'qc' || c === 'québec') return 'quebec';
  if (c === 'bc' || c === 'colombie-britannique') return 'british-columbia';
  if (c === 'ab') return 'alberta';
  if (c === 'on') return 'ontario';
  if (c === 'nb' || c === 'nouveau-brunswick') return 'new-brunswick';
  if (c === 'ns' || c === 'nouvelle-ecosse' || c === 'nouvelle-écosse') return 'nova-scotia';
  if (c === 'prince-edward-island' || c === 'pe' || c === 'ipe') return 'pei';
  if (c === 'mb') return 'manitoba';
  if (c === 'sk') return 'saskatchewan';
  return SILHOUETTE_PATHS[c] ? c : 'ontario';
}

export default function ProvinceSilhouette({ code, className = 'h-20 w-24' }: ProvinceSilhouetteProps) {
  const key = normalizeSilhouetteKey(code);
  const paths = SILHOUETTE_PATHS[key] || SILHOUETTE_PATHS.ontario;

  return (
    <svg
      viewBox="0 0 120 100"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      {paths.map((d, idx) => (
        <path
          key={idx}
          d={d}
          className="fill-[#e6efff] stroke-[#0f51ec]/70 group-hover:fill-[#d6e5ff] group-hover:stroke-[#0f51ec] transition-colors duration-300"
          strokeWidth={1.75}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
