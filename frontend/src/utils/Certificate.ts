import { Certificate } from '../types/Certificate';

/**
 * Copia il testo negli appunti
 */
export const copyToClipboard = async (text: string): Promise<void> => {
  try {
    await navigator.clipboard.writeText(text);
    alert('Copiato negli appunti!');
  } catch (err) {
    console.error('Errore nella copia:', err);
    alert('Errore durante la copia negli appunti');
  }
};

/**
 * Calcola le statistiche dei certificati
 */
export const calculateStats = (certificates: Certificate[]) => {
  return {
    total: certificates.length,
    active: certificates.filter(c => c.status === 'issued').length,
    processing: certificates.filter(c => c.status === 'accepted' || c.status === 'sectigo_sent' || c.status === 'csr_generated' || c.status === 'sectigo_signed' || c.status === 'certificate_ready').length,
    errors: certificates.filter(c => c.status.includes('error') || c.status.includes('error')).length
  };
};