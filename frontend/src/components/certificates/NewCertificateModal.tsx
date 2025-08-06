// NewCertificateModal.tsx - Modal per creare un nuovo certificato

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { NewCertificateForm } from '../../types/Certificate';
import CountrySelector from './CountrySelector';

interface NewCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (certificateData: NewCertificateForm) => Promise<void>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

const NewCertificateModal: React.FC<NewCertificateModalProps> = ({
  isOpen,
  onClose,
  onSubmit
}) => {
  const [formData, setFormData] = useState<NewCertificateForm>({
    commonName: '',
    sans: [],
    comment: '',
    organizationName: '',
    state: '',
    locality: '',
    country_code: '',
    country: 'custom'
  });
  const [sanInput, setSanInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleAddSan = (): void => {
    if (sanInput.trim() && !formData.sans.includes(sanInput.trim())) {
      setFormData(prev => ({
        ...prev,
        sans: [...prev.sans, sanInput.trim()]
      }));
      setSanInput('');
    }
  };

  const handleRemoveSan = (sanToRemove: string): void => {
    setFormData(prev => ({
      ...prev,
      sans: prev.sans.filter(san => san !== sanToRemove)
    }));
  };

  const handleSubmit = async (): Promise<void> => {

    // Validazione
    if (!formData.commonName || !formData.country_code.trim()) {
      alert('Compila tutti i campi obbligatori correttamente');
      return;
    }

    // Validazione codice paese (deve essere esattamente 2 lettere)
    if (formData.country_code.length !== 2) {
      alert('Il codice paese deve essere esattamente 2 lettere (es. IT, US, FR)');
      return;
    }

    if (!formData.commonName) {
      alert('Compila tutti i campi obbligatori correttamente');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
      // Reset form dopo il successo
      setFormData({
        commonName: '',
        sans: [],
        comment: '',
        organizationName: '',
        state: '',
        locality: '',
        country_code: '',
        country: 'custom'
      });
      setSanInput('');
      onClose();
    } catch (error) {
      console.error('Errore durante la creazione del certificato:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCountryChange = (country: string, code: string) => {
    setFormData(prev => ({
      ...prev,
      country,
      country_code: code
    }));
  };

  const handleCountryCodeChange = (code: string) => {
    setFormData(prev => ({
      ...prev,
      country_code: code
    }));
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSan();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900">Nuovo Certificato</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form */}
        <div className="px-6 py-4 space-y-4">
          {/* Common Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Common Name *
            </label>
            <input
              type="text"
              required
              value={formData.commonName}
              onChange={(e) => setFormData(prev => ({ ...prev, commonName: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="example.com"
            />
          </div>

          {/* SANs */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Subject Alternative Names (SANs)
            </label>
            <div className="flex space-x-2 mb-2">
              <input
                type="text"
                value={sanInput}
                onChange={(e) => setSanInput(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="www.example.com"
              />
              <button
                type="button"
                onClick={handleAddSan}
                className="px-3 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
              >
                Aggiungi
              </button>
            </div>
            
            {formData.sans.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.sans.map((san, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200"
                  >
                    {san}
                    <button
                      type="button"
                      onClick={() => handleRemoveSan(san)}
                      className="ml-1 text-blue-600 hover:text-blue-800"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Organization */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Organization Unit
            </label>
            <input
              type="text"
              value={formData.organizationName}
              onChange={(e) => setFormData(prev => ({ ...prev, organizationName: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="OU"
            />
          </div>

          {/* Locality */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Locality
            </label>
            <input
              type="text"
              value={formData.locality}
              onChange={(e) => setFormData(prev => ({ ...prev, locality: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="City"
            />
          </div>

          {/* State or Province */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              State
            </label>
            <input
              type="text"
              value={formData.state}
              onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="State or Province"
            />
          </div>

          {/* Country Selector */}
          <CountrySelector
            selectedCountry={formData.country}
            countryCode={formData.country_code}
            onCountryChange={handleCountryChange}
            onCountryCodeChange={handleCountryCodeChange}
          />

          {/* Comment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Commento
            </label>
            <textarea
              value={formData.comment}
              onChange={(e) => setFormData(prev => ({ ...prev, comment: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Note aggiuntive..."
            />
          </div>

          {/* Buttons */}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className={`px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors ${
                isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              Annulla
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className={`px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center ${
                isSubmitting ? 'opacity-75 cursor-not-allowed' : ''
              }`}
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creazione in corso...
                </>
              ) : (
                'Crea Certificato'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewCertificateModal;