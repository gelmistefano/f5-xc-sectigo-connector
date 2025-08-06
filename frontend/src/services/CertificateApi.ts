// apiService.ts - Servizio per le chiamate API

import { Certificate, NewCertificateForm } from '../types/Certificate';

/**
 * Servizio per gestire tutte le chiamate API relative ai certificati
 */
class ApiService {
  private baseUrl = '/api/v2';

  /**
   * Recupera tutti i certificati
   */
  async fetchCertificates(): Promise<Certificate[]> {
    try {
      const response = await fetch(`${this.baseUrl}/certificates/`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Errore HTTP: ${response.status} - ${response.statusText}`);
      }

      const data = await response.json();

      // Assumendo che l'API ritorni un array di certificati o un oggetto con una proprietà 'certificates'
      return data.items || [];

    } catch (error) {
      console.error('Errore nel caricamento dei certificati:', error);
      throw error;
    }
  }

  /**
   * Crea un nuovo certificato
   */
  async createCertificate(certificateData: NewCertificateForm): Promise<Certificate> {
    try {
      const response = await fetch(`${this.baseUrl}/certificates/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          common_name: certificateData.commonName,
          sans: certificateData.sans,
          organization_name: certificateData.organizationName,
          state: certificateData.state,
          locality: certificateData.locality,
          country: certificateData.country_code,
          comment: certificateData.comment || undefined
        })
      });

      if (!response.ok) {
        throw new Error(`Errore nella creazione: ${response.status}`);
      }

      return await response.json();

    } catch (error) {
      console.error('Errore nella creazione del certificato:', error);
      throw error;
    }
  }

  /**
   * Rinnova un certificato esistente
   */
  async renewCertificate(id: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/certificates/${id}/renew`, {
        method: 'PATCH'
      });

      if (!response.ok) {
        throw new Error(`Errore nel rinnovo: ${response.status}`);
      }

    } catch (error) {
      console.error(`Errore nel rinnovo del certificato ${id}:`, error);
      throw error;
    }
  }

  /**
   * Revoca un certificato esistente
   */
  async revokeCertificate(id: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/certificates/${id}/`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Errore nella revoca: ${response.status}`);
      }

    } catch (error) {
      console.error(`Errore nella revoca del certificato ${id}:`, error);
      throw error;
    }
  }

  /**
   * Dati mock per sviluppo/testing
   */
  getMockData(): Certificate[] {
    return [
      {
        _id: "1",
        commonName: "example.com",
        status: "issued",
        expiresAt: "2025-12-01",
        createdAt: "2025-01-01",
        organizationName: "IT Department",
        state: "California",
        certificate: "-----BEGIN CERTIFICATE-----\nMIIDXTCCAkWgAwIBAgIJAKoK/heBjcOuMA0GCSqGSIb3DQEBBQUAMEUxCzAJBgNV\nBAYTAkFVMRMwEQYDVQQIDApTb21lLVN0YXRlMSEwHwYDVQQKDBhJbnRlcm5ldCBX\naWRnaXRzIFB0eSBMdGQwHhcNMTUwNDA4MDkyNTUyWhcNMTUwNTA4MDkyNTUyWjBF\nMQswCQYDVQQGEwJBVTETMBEGA1UECAwKU29tZS1TdGF0ZTEhMB8GA1UECgwYSW50\nZXJuZXQgV2lkZ2l0cyBQdHkgTHRkMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIB\nCgKCAQEAuuoiQhOpHgzUGmZWZvDNE9HvK4UXz6v7lbUtw5ddnCZF8YHXFS0LiTOw\n-----END CERTIFICATE-----"
      },
      {
        _id: "2",
        commonName: "test.example.com",
        status: "accepted",
        expiresAt: "2025-11-15",
        createdAt: "2025-01-02",
        organizationName: "Development",
        state: "New York",
        certificate: ""
      },
      {
        _id: "3",
        commonName: "api.example.com",
        status: "sectigo_sent",
        expiresAt: "2025-10-30",
        createdAt: "2025-01-03",
        organizationName: "API Team",
        state: "Texas",
        certificate: ""
      },
      {
        _id: "4",
        commonName: "old.example.com",
        status: "f5xc_error",
        expiresAt: "2025-09-20",
        createdAt: "2025-01-04",
        organizationName: "Legacy Systems",
        state: "Florida",
        certificate: "-----BEGIN CERTIFICATE-----\nMIIDXTCCAkWgAwIBAgIJAKoK/heBjcOuMA0GCSqGSIb3DQEBBQUAMEUxCzAJBgNV\nBAYTAkFVMRMwEQYDVQQIDApTb21lLVN0YXRlMSEwHwYDVQQKDBhJbnRlcm5ldCBX\naWRnaXRzIFB0eSBMdGQwHhcNMTUwNDA4MDkyNTUyWhcNMTUwNTA4MDkyNTUyWjBF\n-----END CERTIFICATE-----",
        error_message: "Errore durante il caricamento su F5XC"
      }
    ];
  }
}

// Esporta un'istanza singleton del servizio
export const apiService = new ApiService();