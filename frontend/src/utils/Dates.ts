/**
 * Formatta una data in formato italiano
 */
export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('it-IT');
};

/**
 * Rilascia il numero di giorni rimanenti fino alla scadenza di un certificato
 */
export const daysUntilExpiry = (expiresAt: string): number => {
  const today = new Date();
  const expiryDate = new Date(expiresAt);
  return Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

/**
 * Verifica se un certificato scade nei prossimi 10 giorni
 */
export const isExpiringSoon = (expiresAt: string): boolean => {
  const today = new Date();
  const expiryDate = new Date(expiresAt);
  const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return daysUntilExpiry <= 10 && daysUntilExpiry > 0;
};

/**
 * Verifica se un certificato è scaduto
 */
export const isExpired = (expiresAt: string): boolean => {
  return new Date(expiresAt) < new Date();
};