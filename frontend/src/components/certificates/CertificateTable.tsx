// CertificateTable.tsx - Componente per la tabella dei certificati

import React from 'react';
import { Eye, RotateCcw, Trash2 } from 'lucide-react';
import { Certificate } from '../../types/Certificate';
import { formatDate, isExpired, isExpiringSoon, daysUntilExpiry } from '../../utils/Dates';
import StatusBadge from './StatusBadge';

interface CertificateTableProps {
  certificates: Certificate[];
  loading: boolean;
  error: string | null;
  onViewDetails: (certificate: Certificate) => void;
  onRenew: (id: string) => void;
  onRevoke: (id: string) => void;
}

const CertificateTable: React.FC<CertificateTableProps> = ({
  certificates,
  loading,
  error,
  onViewDetails,
  onRenew,
  onRevoke
}) => {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Elenco Certificati</h2>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Common Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Stato
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Scadenza
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Creato
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Azioni
              </th>
            </tr>
          </thead>
          
          <tbody className="bg-white divide-y divide-gray-200">
            {certificates.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                  {error ? 'Errore nel caricamento dei certificati' : 'Nessun certificato trovato'}
                </td>
              </tr>
            ) : (
              certificates.map((cert) => (
                <tr key={cert._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{cert.commonName}</div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={cert.status} />
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {cert.status === 'issued' ? (
                      <div className={`${
                        isExpired(cert.expiresAt) 
                          ? 'text-red-600 font-semibold' 
                          : isExpiringSoon(cert.expiresAt) 
                          ? 'text-yellow-600 font-semibold' 
                          : 'text-green-700 font-semibold'
                      }`}>
                        {formatDate(cert.expiresAt)}
                        {!isExpired(cert.expiresAt) && !isExpiringSoon(cert.expiresAt) && <span className="ml-1 text-xs"> ({daysUntilExpiry(cert.expiresAt)} Giorni Rimanenti)</span>}
                        {isExpired(cert.expiresAt) && <span className="ml-1 text-xs">(Scaduto)</span>}
                        {isExpiringSoon(cert.expiresAt) && !isExpired(cert.expiresAt) && <span className="ml-1 text-xs">(Scade presto)</span>}
                      </div>
                    ) : (
                      <div className="text-gray-500 italic">Non emesso</div>
                    )}
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(cert.createdAt)}
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-2">
                      {/* <button
                        onClick={() => onViewDetails(cert)}
                        className="inline-flex items-center px-3 py-1.5 border border-blue-300 text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors text-sm"
                        title="Visualizza dettagli certificato"
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Dettagli
                      </button>
                      
                      {cert.status === 'issued' ? (
                        <button
                          onClick={() => onRenew(cert.id)}
                          className="inline-flex items-center px-3 py-1.5 border border-green-300 text-green-700 bg-green-50 rounded-md hover:bg-green-100 transition-colors text-sm"
                          title="Rinnova certificato"
                        >
                          <RotateCcw className="w-3 h-3 mr-1" />
                          Rinnova
                        </button>
                      ) : (
                        <button
                          disabled
                          className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-gray-700 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors text-sm cursor-not-allowed"
                          title="Rinnova certificato (non emesso)"
                        >
                          <RotateCcw className="w-3 h-3 mr-1" />
                          Rinnova
                        </button>
                      )}

                      <button
                        onClick={() => onRevoke(cert.id)}
                        className="inline-flex items-center px-3 py-1.5 border border-red-300 text-red-700 bg-red-50 rounded-md hover:bg-red-100 transition-colors text-sm"
                        title="Revoca certificato"
                        >
                        <Trash2 className="w-3 h-3 mr-1" />
                        
                      </button> */}

                      <button
                        onClick={() => onViewDetails(cert)}
                        className="inline-flex items-center px-3 py-1.5 border border-blue-300 text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors text-sm">
                        <Eye className="w-4 h-4" />
                        <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                          Dettagli
                        </span>
                      </button>

                      {cert.status === 'issued' ? (
                        <button onClick={() => onRenew(cert._id)} className="inline-flex items-center px-3 py-1.5 border border-green-300 text-green-700 bg-green-50 rounded-md hover:bg-green-100 transition-colors text-sm">
                          <RotateCcw className="w-4 h-4" />
                          <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            Rinnova
                          </span>
                        </button>
                      ) : (
                        <button disabled className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-gray-700 bg-gray-50 rounded-md hover:bg-gray-100 transition-colors text-sm cursor-not-allowed">
                          <RotateCcw className="w-4 h-4" />
                          <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            Rinnova
                          </span>
                        </button>
                      )}
                      
                      <button 
                        className="inline-flex items-center px-3 py-1.5 border border-red-300 text-red-700 bg-red-50 rounded-md hover:bg-red-100 transition-colors text-sm"
                        onClick={() => onRevoke(cert._id)}
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                          { cert.status === 'issued' ? (
                            "Revoca"
                          ) : (
                            "Cancella"
                          )}
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CertificateTable;