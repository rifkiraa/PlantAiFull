export const mapDiseaseToHealth = (diseaseData) => {
  const severityScore = diseaseData.severity_score
  const healthScore = Math.max(0, 100 - severityScore)

  return {
    plant: diseaseData.plant_name,
    disease: diseaseData.disease_name,
    severity: diseaseData.severity_level,
    severityScore,
    healthScore,
    recommendation: diseaseData.recommendation,
  }
}
