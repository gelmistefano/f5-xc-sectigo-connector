// CertificateDetailsModal.tsx - Modal per visualizzare i dettagli del certificato

import React from 'react';
import { X } from 'lucide-react';
import { Certificate } from '../../types/Certificate';
import { formatDate } from '../../utils/Dates';
import { copyToClipboard } from '../../utils/Certificate';
import StatusBadge from './StatusBadge';

interface CertificateDetailsModalProps {
  isOpen: boolean;
  certificate: Certificate | null;
  onClose: () => void;
}

const CertificateDetailsModal: React.FC<CertificateDetailsModalProps> = ({
  isOpen,
  certificate,
  onClose
}) => {
  if (!isOpen || !certificate) return null;

  const handleCopyPEM = () => {
    if (certificate.certificate) {
      copyToClipboard(certificate.certificate);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900">Dettagli Certificato</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-6">
          {/* Informazioni Generali */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-3">Informazioni Generali</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-500">Common Name</label>
                <p className="mt-1 text-sm text-gray-900">{certificate.commonName}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-500">Stato</label>
                <div className="mt-1">
                  <StatusBadge status={certificate.status} />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-500">Data Scadenza</label>
                <p className="mt-1 text-sm text-gray-900">{formatDate(certificate.expiresAt)}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-500">Data Creazione</label>
                <p className="mt-1 text-sm text-gray-900">{formatDate(certificate.createdAt)}</p>
              </div>
              
              {certificate.organizationName && (
                <div>
                  <label className="block text-sm font-medium text-gray-500">Organizational Unit (OU)</label>
                  <p className="mt-1 text-sm text-gray-900">{certificate.organizationName}</p>
                </div>
              )}
              
              {certificate.locality && (
                <div>
                  <label className="block text-sm font-medium text-gray-500">Locality</label>
                  <p className="mt-1 text-sm text-gray-900">{certificate.locality}</p>
                </div>
              )}

              {certificate.country && (
                <div>
                  <label className="block text-sm font-medium text-gray-500">Country</label>
                  <p className="mt-1 text-sm text-gray-900">{certificate.country}</p>
                </div>
              )}

              {certificate.state && (
                <div>
                  <label className="block text-sm font-medium text-gray-500">State</label>
                  <p className="mt-1 text-sm text-gray-900">{certificate.state}</p>
                </div>
              )}

              {certificate.sectigoId && (
                <div>
                  <label className="block text-sm font-medium text-gray-500">ID Richiesta Sectigo</label>
                  <p className="mt-1 text-sm text-gray-900">{certificate.sectigoId}</p>
                </div>
              )}
            </div>
          </div>

          {/* Subject Alternative Names */}
          {certificate.sans && certificate.sans.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-3">Subject Alternative Names (SANs)</h4>
              <div className="flex flex-wrap gap-2">
                {certificate.sans.map((san, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200"
                  >
                    {san}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Commento */}
          {certificate.comment && (
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-3">Commento</h4>
              <p className="text-sm text-gray-900 bg-gray-50 p-3 rounded-md">{certificate.comment}</p>
            </div>
          )}

          {/* Certificato PEM */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-3">Certificato (PEM)</h4>
            {certificate.certificate && !certificate.status.includes("error") ? (
              <>
                <div className="bg-gray-900 text-green-400 p-4 rounded-md overflow-x-auto">
                  <pre className="text-xs font-mono whitespace-pre-wrap">
                    {certificate.certificate}
                  </pre>
                </div>
                <button
                  onClick={handleCopyPEM}
                  className="mt-2 inline-flex items-center px-3 py-1.5 border border-gray-300 text-gray-700 bg-white rounded-md hover:bg-gray-50 transition-colors text-sm"
                >
                  Copia negli Appunti
                </button>
              </>
            ) : (
              <p className="text-sm text-gray-500 bg-gray-50 p-3 rounded-md italic">
                Certificato non ancora disponibile (stato: {certificate.status}) <br />
                Errore: {certificate.status.includes('error') ? certificate.error_message ? certificate.error_message : ('Errore Sconosciuto') : 'Certificato non ancora emesso'}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
};

export default CertificateDetailsModal;