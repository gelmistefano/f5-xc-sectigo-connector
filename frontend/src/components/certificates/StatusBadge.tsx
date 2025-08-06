// StatusBadge.tsx - Componente per il badge dello stato del certificato

import React from 'react';
import { AlertCircle, CheckCircle, Clock, Send, XCircle } from 'lucide-react';
import { CertificateStatus, StatusConfig } from '../../types/Certificate';

interface StatusBadgeProps {
  status: CertificateStatus;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const statusConfig: Record<CertificateStatus | 'other', StatusConfig> = {
    accepted: { 
      color: 'bg-yellow-100 text-yellow-800 border-yellow-200', 
      icon: Clock, 
      text: 'In Elaborazione' 
    },
    csr_generated: { 
      color: 'bg-yellow-100 text-yellow-800 border-yellow-200', 
      icon: Clock, 
      text: 'In Elaborazione' 
    },
    sectigo_sent: { 
      color: 'bg-blue-100 text-blue-800 border-blue-200', 
      icon: Send, 
      text: 'Inviato a Sectigo' 
    },
    sectigo_signed: {
      color: 'bg-blue-100 text-blue-800 border-blue-200',
      icon: Send,
      text: 'Firmato da Sectigo'
    },
    certificate_ready: {
      color: 'bg-blue-100 text-blue-800 border-blue-200',
      icon: CheckCircle,
      text: 'Certificato Pronto'
    },
    issued: { 
      color: 'bg-green-100 text-green-800 border-green-200', 
      icon: CheckCircle, 
      text: 'Attivo' 
    },
    sectigo_error: { 
      color: 'bg-red-100 text-red-800 border-red-200', 
      icon: XCircle, 
      text: 'Errore Sectigo' 
    },
    csr_error: { 
      color: 'bg-red-100 text-red-800 border-red-200', 
      icon: XCircle, 
      text: 'Errore Blindfold' 
    },
    f5xc_error: { 
      color: 'bg-red-100 text-red-800 border-red-200', 
      icon: XCircle, 
      text: 'Errore F5' 
    },
    failed: { 
      color: 'bg-red-100 text-red-800 border-red-200', 
      icon: XCircle, 
      text: 'Errore Generico' 
    },
    other: { 
      color: 'bg-gray-100 text-gray-800 border-gray-200', 
      icon: AlertCircle, 
      text: 'Errore Sconosciuto' 
    }
  };

  const config = statusConfig[status] || statusConfig.other;
  const IconComponent = config.icon;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
      <IconComponent className="w-3 h-3 mr-1" />
      {config.text}
    </span>
  );
};

export default StatusBadge;