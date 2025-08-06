// CountrySelector.tsx - Componente per la selezione del paese

import React from 'react';
import { countries, CUSTOM_COUNTRY, Country } from '../../utils/Country';

interface CountrySelectorProps {
  selectedCountry: string;
  countryCode: string;
  onCountryChange: (country: string, code: string) => void;
  onCountryCodeChange: (code: string) => void;
}

const CountrySelector: React.FC<CountrySelectorProps> = ({
  selectedCountry,
  countryCode,
  onCountryChange,
  onCountryCodeChange
}) => {
  
  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    
    if (selectedValue === "custom") {
      // Modalità Custom - reset del codice e abilita input
      onCountryChange("custom", "");
    } else {
      // Trova il paese selezionato e imposta il codice automaticamente
      const selectedCountryObj = countries.find(country => country.name === selectedValue);
      if (selectedCountryObj) {
        onCountryChange(selectedCountryObj.name, selectedCountryObj.code);
      }
    }
  };

  const isCustomMode = selectedCountry === "custom";

  return (
    <div className="space-y-4">
      {/* Menu a tendina per il paese */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Country *
        </label>
        <select
          value={selectedCountry === "custom" ? "custom" : selectedCountry}
          onChange={handleCountryChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          required
        >
          {/* Opzione Custom come default */}
          <option value="custom">{CUSTOM_COUNTRY.name}</option>
          
          {/* Separatore visivo */}
          <option disabled>──────────</option>
          
          {/* Lista paesi ordinata alfabeticamente */}
          {countries.map((country) => (
            <option key={country.code} value={country.name}>
              {country.name}
            </option>
          ))}
        </select>
      </div>

      {/* Campo codice paese */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Country Code (Alpha-2) *
        </label>
        <div className="relative">
          <input
            type="text"
            value={countryCode}
            onChange={(e) => onCountryCodeChange(e.target.value.toUpperCase())}
            className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              !isCustomMode ? 'bg-gray-100 cursor-not-allowed' : ''
            }`}
            placeholder={isCustomMode ? "Es. IT, US, FR..." : "Auto-compilato"}
            maxLength={2}
            readOnly={!isCustomMode}
            required
          />
          {!isCustomMode && (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3">
              <span className="text-xs text-gray-500">Auto</span>
            </div>
          )}
        </div>
        <p className="mt-1 text-xs text-gray-500">
          {isCustomMode 
            ? "Inserisci manualmente il codice paese a 2 lettere (ISO 3166-1 alpha-2)"
            : "Codice automaticamente compilato in base al paese selezionato"
          }
        </p>
      </div>
    </div>
  );
};

export default CountrySelector;