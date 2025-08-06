// StatsCards.tsx - Componente per le carte delle statistiche

import React from 'react';
import { Certificate } from '../../types/Certificate';
import { calculateStats } from '../../utils/Certificate';

interface StatsCardsProps {
  certificates: Certificate[];
}

const StatsCards: React.FC<StatsCardsProps> = ({ certificates }) => {
  const stats = calculateStats(certificates);

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
        <div className="text-gray-600 text-sm">Certificati Totali</div>
      </div>
      
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="text-2xl font-bold text-green-600">{stats.active}</div>
        <div className="text-gray-600 text-sm">Attivi</div>
      </div>
      
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="text-2xl font-bold text-yellow-600">{stats.processing}</div>
        <div className="text-gray-600 text-sm">In Elaborazione</div>
      </div>
      
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="text-2xl font-bold text-red-600">{stats.errors}</div>
        <div className="text-gray-600 text-sm">Con Errori</div>
      </div>
    </div>
  );
};

export default StatsCards;