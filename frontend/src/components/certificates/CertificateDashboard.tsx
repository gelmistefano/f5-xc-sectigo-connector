// CertificateDashboard.tsx - Dashboard principale (file principale)

import React, { useState, useEffect } from 'react';
import { Plus, RotateCcw, AlertCircle } from 'lucide-react';

// Importa i componenti e servizi
import { Certificate, NewCertificateForm } from '../../types/Certificate';
import { apiService } from '../../services/CertificateApi';
import StatsCards from './StatsCard';
import CertificateTable from './CertificateTable';
import CertificateDetailsModal from './CertificateDetailModal';
import NewCertificateModal from './NewCertificateModal';
import NotificationBanner from './NotificationBanner';

const CertificateDashboard: React.FC = () => {
  // Stati principali
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // Stati per i modal
  const [showNewCertModal, setShowNewCertModal] = useState<boolean>(false);
  const [showDetailsModal, setShowDetailsModal] = useState<boolean>(false);
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);

    // Stati per le notifiche
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
    isVisible: boolean;
  }>({
    type: 'success',
    message: '',
    isVisible: false
  });

  /**
   * Carica i certificati dall'API
   */
  const fetchCertificates = async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await apiService.fetchCertificates();
      setCertificates(data);
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Errore sconosciuto nel caricamento dei certificati';
      setError(errorMessage);
      
      // Fallback ai dati mock in caso di errore (utile per sviluppo)
      setCertificates(apiService.getMockData());
      
    } finally {
      setLoading(false);
    }
  };

  /**
   * Carica i certificati al mount del componente
   */
  useEffect(() => {
    fetchCertificates();
  }, []);

  /**
   * Mostra notifica di successo
   */
  const showSuccessNotification = (message: string) => {
    setNotification({
      type: 'success',
      message,
      isVisible: true
    });
  };

  /**
   * Mostra notifica di errore
   */
  const showErrorNotification = (message: string) => {
    setNotification({
      type: 'error',
      message,
      isVisible: true
    });
  };

  /**
   * Chiude la notifica
   */
  const closeNotification = () => {
    setNotification(prev => ({ ...prev, isVisible: false }));
  };

  /**
   * Gestisce la visualizzazione dei dettagli di un certificato
   */
  const handleViewDetails = (certificate: Certificate): void => {
    setSelectedCertificate(certificate);
    setShowDetailsModal(true);
  };

  /**
   * Gestisce la creazione di un nuovo certificato
   */
  const handleCreateCertificate = async (certificateData: NewCertificateForm): Promise<void> => {
    try {
      await apiService.createCertificate(certificateData);
      
      // Ricarica i certificati dopo la creazione
      await fetchCertificates();
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Errore nella creazione del certificato';
      alert(`Errore: ${errorMessage}`);
      throw error; // Rilancia l'errore per far gestire al modal
    }
  };

  /**
   * Gestisce il rinnovo di un certificato
   */
  const handleRenew = async (id: string): Promise<void> => {
    if (window.confirm('Sei sicuro di voler rinnovare questo certificato?')) {
      try {
        await apiService.renewCertificate(id);
        
        // Ricarica i certificati dopo il rinnovo
        await fetchCertificates();
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Errore nel rinnovo del certificato';
        alert(`Errore: ${errorMessage}`);
      }
    }
  };

  /**
   * Gestisce la revoca di un certificato
   */
  const handleRevoke = async (id: string): Promise<void> => {
    if (window.confirm('Funzione non implementata. Procedendo cancellerai la entry dal DB. Vuoi procedere?')) {
      try {
        await apiService.revokeCertificate(id);
        
        // Ricarica i certificati dopo la revoca
        await fetchCertificates();
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Errore nella revoca del certificato';
        alert(`Errore: ${errorMessage}`);
      }
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Caricamento certificati...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-max mx-auto">
        
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Gestione Certificati</h1>
                <p className="text-gray-600 mt-1">Monitora e gestisci il ciclo di vita dei certificati SSL</p>
                
                {/* Messaggio di errore */}
                {error && (
                  <div className="mt-2 flex items-center text-red-600 text-sm">
                    <AlertCircle className="w-4 h-4 mr-1" />
                    {error}
                    <button 
                      onClick={fetchCertificates}
                      className="ml-2 text-blue-600 hover:text-blue-800 underline"
                    >
                      Riprova
                    </button>
                  </div>
                )}
              </div>
              
              {/* Pulsanti di azione */}
              <div className="flex space-x-2">
                <button
                  onClick={fetchCertificates}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 bg-white rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  disabled={loading}
                >
                  <RotateCcw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Ricarica
                </button>
                
                <button
                  onClick={() => setShowNewCertModal(true)}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Nuovo Certificato
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Statistiche */}
        <StatsCards certificates={certificates} />

        {/* Tabella Certificati */}
        <CertificateTable
          certificates={certificates}
          loading={loading}
          error={error}
          onViewDetails={handleViewDetails}
          onRenew={handleRenew}
          onRevoke={handleRevoke}
        />

        {/* Modal Dettagli Certificato */}
        <CertificateDetailsModal
          isOpen={showDetailsModal}
          certificate={selectedCertificate}
          onClose={() => setShowDetailsModal(false)}
        />

        {/* Modal Nuovo Certificato */}
        <NewCertificateModal
          isOpen={showNewCertModal}
          onClose={() => setShowNewCertModal(false)}
          onSubmit={handleCreateCertificate}
          onSuccess={showSuccessNotification}
          onError={showErrorNotification}
        />
        
        {/* Banner Notifiche */}
        <NotificationBanner
          type={notification.type}
          message={notification.message}
          isVisible={notification.isVisible}
          onClose={closeNotification}
        />

      </div>
    </div>
  );
};

export default CertificateDashboard;