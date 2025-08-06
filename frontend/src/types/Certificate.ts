// types.ts - Definizioni dei tipi TypeScript

export interface Certificate {
  _id: string;
  commonName: string;
  status: CertificateStatus;
  expiresAt: string;
  createdAt: string;
  sans?: string[];
  comment?: string;
  // Campi per i dettagli
  organizationName?: string;
  state?: string;
  locality?: string;
  country?: string; // Nome completo del paese, ad esempio "Italia"
  sectigoId?: string; // ID della richiesta Sectigo
  certificate?: string;
  error_message?: string; // Messaggio di errore se presente
}

export type CertificateStatus =
  | 'accepted'
  | 'csr_generated'
  | 'sectigo_sent'
  | 'sectigo_signed'
  | 'certificate_ready'
  | 'sectigo_error'
  | 'csr_error'
  | 'f5xc_error'
  | 'issued'
  | 'failed'; // Per gestire errori sconosciuti

export interface NewCertificateForm {
  commonName: string;
  sans: string[];
  comment: string;
  organizationName: string;
  state: string;
  locality: string;
  country_code: string;
  country: string;
}

export interface StatusConfig {
  color: string;
  icon: React.ComponentType<{ className?: string }>;
  text: string;
}