// Hybrid reasoning berbasis rules
export const hybridReasoning = ({ intent, context }) => {
  // Contoh rule sederhana
  if (context.leafColor === "kuning" && context.soil === "basah") {
    return {
      answer: "Daun kuning dengan tanah basah bisa menandakan overwatering.",
      confidence: 0.9,
      context
    };
  }

  if (context.leafColor === "hijau" && context.soil === "kering") {
    return {
      answer: "Tanaman terlihat sehat, tapi perhatikan penyiraman.",
      confidence: 0.85,
      context
    };
  }

  // fallback jika tidak ada rule cocok
  return null;
};
