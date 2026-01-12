// Mock ekstraksi fitur dari gambar
export const extractImageFeatures = async (image) => {
  // image bisa berupa URL atau file
  return {
    colorHistogram: [0.2, 0.5, 0.3],
    texture: "smooth",
    leafShape: "oval"
  };
};
