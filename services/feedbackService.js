// Mock penyesuaian confidence berbasis feedback
export const adjustConfidence = async (intent) => {
  if (!intent) return 0;
  if (intent.confidence > 0.8) return 0.05;
  if (intent.confidence > 0.6) return 0.1;
  return 0.2;
};
