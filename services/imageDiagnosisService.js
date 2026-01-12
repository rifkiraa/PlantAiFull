// Mock diagnosa berdasarkan fitur
export const diagnoseFromImage = (features) => {
  // Sederhana, hanya simulasi
  if (features.colorHistogram[0] > 0.3) return "daun terlihat sehat dan hijau.";
  if (features.texture === "dry") return "daun terlihat kering dan membutuhkan air.";
  return "tanaman terlihat normal.";
};
