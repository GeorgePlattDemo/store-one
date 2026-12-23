/** Participation levels a Store One node may declare. Default remains FULL_CELL. */
export const participationLevels = [
  'OFF',
  'QUOTE_ONLY',
  'STOCK_AND_CUT',
  'FULL_CELL',
  'SERVICE_PROVIDER',
];

const CUT_OPS = new Set(['CROSSCUT', 'RIP', 'MITER_LIMITED']);

export function levelOf(settings) {
  return settings?.participationLevel || 'FULL_CELL';
}

function featureKinds(part) {
  if (!part || typeof part !== 'object') return [];
  return [
    ...(part.features || []).map((f) => f?.kind),
    ...(part.spots || []).map((f) => f?.kind),
    ...(part.edgeProfiles || []).map((f) => f?.kind),
  ];
}

/** First required operation outside stock-and-cut, or null when the job is cut-only. */
export function blockedCutOp(request) {
  const demand = request?.demand || {};
  const ops = [
    ...(demand.requiredOps || []),
    ...(demand.parts || []).flatMap(featureKinds),
    ...(demand.cutPackages || []).flatMap((pkg) => (pkg.parts || []).flatMap(featureKinds)),
    ...(demand.features || []).map((f) => f?.kind),
  ].filter(Boolean);
  return ops.find((op) => !CUT_OPS.has(op)) || null;
}
