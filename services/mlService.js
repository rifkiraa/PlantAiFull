export const callMLModel = async (imageBuffer) => {
  // Simulasi deteksi
  return {
    id: "plant123",
    common_name: "Monstera Deliciosa",
    scientific_name: "Monstera deliciosa",
    description: "Tumbuhan tropis dengan daun besar dan berlubang.",
    care: "Siram mingguan, cahaya tidak langsung, lingkungan lembap.",
    confidence: 0.95,
    image_url: "https://example.com/monstera.jpg",
  };
};
