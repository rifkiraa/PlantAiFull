// Simulasi deteksi intent dengan ML (mock)
export const detectIntentML = (message) => {
  message = message.toLowerCase();

  // Contoh sederhana intent
  const intents = [
    { keyword: "air", answer: "Sepertinya tanaman membutuhkan penyiraman rutin.", confidence: 0.8 },
    { keyword: "daun", answer: "Periksa warna daun, apakah ada kuning atau bercak?", confidence: 0.75 },
    { keyword: "matahari", answer: "Tanaman ini butuh paparan cahaya cukup.", confidence: 0.7 },
  ];

  const found = intents.find(i => message.includes(i.keyword));
  return found || { answer: null, confidence: 0.0 };
};
