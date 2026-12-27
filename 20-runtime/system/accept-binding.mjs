import { createHash } from 'node:crypto';

// v2 commits to the entire transmitted package, not a second field projection.
export const packageApprovalRevision = pkg =>
  createHash('sha256').update(JSON.stringify(pkg)).digest('hex');

export function readAcceptBinding(body, pkg, now) {
  if (!/^[a-f0-9]{64}$/.test(body.approvalRevision) || typeof body.previewExpiresAt !== 'string' ||
      !Number.isFinite(Date.parse(body.previewExpiresAt)) ||
      (body.previewTokenDigest != null && !/^[a-f0-9]{64}$/.test(body.previewTokenDigest)))
    return { ok: false, code: 'PREVIEW_BINDING_MISSING' };
  if (body.approvalRevision !== packageApprovalRevision(pkg)) return { ok: false, code: 'PREVIEW_REVISION_MISMATCH' };
  if (Date.parse(body.previewExpiresAt) <= now) return { ok: false, code: 'PREVIEW_EXPIRED' };
  return { ok: true, approvalRevision: body.approvalRevision, previewExpiresAt: body.previewExpiresAt,
    previewTokenDigest: body.previewTokenDigest };
}
