// Revision of the package a yard is allowed to see. Measurements and other
// withheld home facts are not part of this hash. Key order is the contract.
import { createHash } from 'node:crypto';

export function packageApprovalRevision(pkg) {
  const geometry = pkg?.definition?.geometry || {};
  const canonical = {
    schema: 'work-package-v1',
    packageId: pkg?.packageId ?? null,
    kind: pkg?.kind ?? null,
    definition: {
      geometry: {
        lengthIn: geometry.lengthIn ?? null,
        widthIn: geometry.widthIn ?? null,
        thicknessIn: geometry.thicknessIn ?? null,
        openingId: geometry.openingId ?? null,
      },
      species: pkg?.definition?.species ?? null,
      requestedSpecies: pkg?.definition?.requestedSpecies ?? null,
      operations: Array.isArray(pkg?.definition?.operations) ? [...pkg.definition.operations] : [],
      providerId: pkg?.definition?.providerId ?? null,
      services: Array.isArray(pkg?.definition?.services) ? [...pkg.definition.services] : [],
    },
  };
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

const HEX = /^[a-f0-9]{64}$/;

export function readAcceptBinding(body, pkg, now) {
  const approvalRevision = body?.approvalRevision;
  const previewExpiresAt = body?.previewExpiresAt;
  const digest = body?.previewTokenDigest;
  if (typeof approvalRevision !== 'string' || !HEX.test(approvalRevision) || typeof previewExpiresAt !== 'string') {
    return { ok: false, code: 'PREVIEW_BINDING_MISSING' };
  }
  const expires = Date.parse(previewExpiresAt);
  if (!Number.isFinite(expires)) return { ok: false, code: 'PREVIEW_BINDING_MISSING' };
  if (digest !== undefined && digest !== null && (typeof digest !== 'string' || !HEX.test(digest))) {
    return { ok: false, code: 'PREVIEW_BINDING_MISSING' };
  }
  if (approvalRevision !== packageApprovalRevision(pkg)) return { ok: false, code: 'PREVIEW_REVISION_MISMATCH' };
  if (expires <= now) return { ok: false, code: 'PREVIEW_EXPIRED' };
  return {
    ok: true,
    approvalRevision,
    previewExpiresAt,
    previewTokenDigest: typeof digest === 'string' ? digest : null,
  };
}
