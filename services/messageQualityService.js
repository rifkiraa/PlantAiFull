// Mock deteksi pesan berkualitas rendah
export const isLowQualityMessage = (message, lastBotMessage) => {
  if (!message || message.trim().length < 3) return true;
  if (message === lastBotMessage) return true;
  return false;
};
