/**
 * Refuse a priced line when the requested identity and the selected SKU disagree.
 * Never rewrite the request onto a different species, grade, or nominal.
 */
export function substitutionRefusal(job, item, refuse) {
  if (!job || !item) return null;
  if (job.materialFamily && item.materialFamily && item.materialFamily !== job.materialFamily) {
    return {
      refuseCode: 'SPECIES_NOT_OFFERED',
      refuseMessage: refuse.SPECIES_NOT_OFFERED,
      notes: [
        `requested=${job.materialFamily}`,
        `sku=${item.sku}`,
        `skuSpecies=${item.materialFamily}`,
        'substitution=refused',
      ],
    };
  }
  if (job.grade && item.grade && item.grade !== job.grade) {
    return {
      refuseCode: 'GRADE_NOT_OFFERED',
      refuseMessage: refuse.GRADE_NOT_OFFERED,
      notes: [
        `requestedGrade=${job.grade}`,
        `sku=${item.sku}`,
        `skuGrade=${item.grade}`,
        'substitution=refused',
      ],
    };
  }
  if (job.nominal && item.nominal && item.nominal !== job.nominal) {
    return {
      refuseCode: 'MATERIAL_NOT_IN_CATALOG',
      refuseMessage: refuse.MATERIAL_NOT_IN_CATALOG,
      notes: [
        `requestedNominal=${job.nominal}`,
        `sku=${item.sku}`,
        `skuNominal=${item.nominal}`,
        'substitution=refused',
      ],
    };
  }
  return null;
}
