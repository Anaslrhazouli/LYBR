import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../lib/apiClient';
import { Button, Card, Input, Alert } from '../components/ui';
import {
  Bank,
  CheckCircle,
  ArrowLeft,
  Spinner,
  Shield,
} from '../components/icons';

/**
 * PayoutSetup - Simple IBAN Setup
 * 
 * Host enters their IBAN and holder name.
 * Platform admin will manually process payouts via SEPA bank transfer.
 */
function PayoutSetup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [iban, setIban] = useState('');
  const [holderName, setHolderName] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Fetch current earnings/IBAN status
  const { data: earnings, isLoading } = useQuery({
    queryKey: ['host-earnings'],
    queryFn: () => apiClient.get('/payouts/earnings').then((r) => r.data),
  });

  // Save IBAN mutation
  const saveIbanMutation = useMutation({
    mutationFn: (data) => apiClient.post('/payouts/iban', data),
    onSuccess: () => {
      setSuccess(true);
      queryClient.invalidateQueries(['host-earnings']);
      setTimeout(() => {
        navigate('/host/payouts');
      }, 2000);
    },
    onError: (err) => {
      setError(err.response?.data?.message || t('payouts.errors.saveFailed', 'Failed to save IBAN'));
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    // Basic validation
    const cleanIban = iban.replace(/\s/g, '').toUpperCase();
    
    if (!cleanIban) {
      setError(t('payouts.errors.ibanRequired', 'IBAN is required'));
      return;
    }

    if (!cleanIban.startsWith('FR') || cleanIban.length !== 27) {
      setError(t('payouts.errors.ibanInvalid', 'Please enter a valid French IBAN (starts with FR, 27 characters)'));
      return;
    }

    if (!holderName.trim()) {
      setError(t('payouts.errors.holderRequired', 'Account holder name is required'));
      return;
    }

    saveIbanMutation.mutate({ iban: cleanIban, holderName: holderName.trim() });
  };

  // Format IBAN with spaces for display
  const formatIban = (value) => {
    const clean = value.replace(/\s/g, '').toUpperCase();
    return clean.replace(/(.{4})/g, '$1 ').trim();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner className="w-8 h-8 text-primary" />
      </div>
    );
  }

  // If success, show confirmation
  if (success) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <Card className="p-8 text-center space-y-6">
          <div className="w-20 h-20 mx-auto rounded-full bg-success/10 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-success" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-dark">
              {t('payouts.setup.successTitle', 'IBAN Saved!')}
            </h1>
            <p className="text-muted max-w-sm mx-auto">
              {t('payouts.setup.successDesc', "Your bank details have been saved. You can now receive payouts.")}
            </p>
          </div>

          <p className="text-sm text-muted">
            {t('payouts.setup.redirecting', 'Redirecting to dashboard...')}
          </p>
        </Card>
      </div>
    );
  }

  // If IBAN already saved
  if (earnings?.hasIban) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <button
          onClick={() => navigate('/host/payouts')}
          className="flex items-center gap-2 text-muted hover:text-dark transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('common.back', 'Back')}
        </button>

        <Card className="p-8 space-y-6">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-success/10 flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-success" />
            </div>
            
            <h1 className="text-2xl font-semibold text-dark">
              {t('payouts.setup.alreadySetup', 'Bank Account Configured')}
            </h1>
            
            <p className="text-muted">
              {t('payouts.setup.alreadySetupDesc', 'Your IBAN is already saved. You can update it below if needed.')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <Alert variant="error">{error}</Alert>}

            <div className="space-y-2">
              <label className="block text-sm font-medium text-dark">
                {t('payouts.setup.ibanLabel', 'IBAN')}
              </label>
              <Input
                value={iban}
                onChange={(e) => setIban(formatIban(e.target.value))}
                placeholder="FR76 1234 5678 9012 3456 7890 123"
                maxLength={33}
                className="font-mono"
              />
              <p className="text-xs text-muted">
                {t('payouts.setup.ibanHint', 'French IBAN starting with FR')}
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-dark">
                {t('payouts.setup.holderLabel', 'Account Holder Name')}
              </label>
              <Input
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Jean Dupont"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full !rounded-lg !normal-case !tracking-normal"
              disabled={saveIbanMutation.isPending}
            >
              {saveIbanMutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <Spinner className="w-4 h-4" />
                  {t('common.saving', 'Saving...')}
                </span>
              ) : (
                t('payouts.setup.updateIban', 'Update IBAN')
              )}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  // Initial setup form
  return (
    <div className="max-w-xl mx-auto py-12">
      <button
        onClick={() => navigate('/host/payouts')}
        className="flex items-center gap-2 text-muted hover:text-dark transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        {t('common.back', 'Back')}
      </button>

      <Card className="p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <Bank className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold text-dark">
            {t('payouts.setup.title', 'Set Up Payouts')}
          </h1>
          <p className="text-muted">
            {t('payouts.setup.subtitle', 'Enter your bank details to receive your earnings')}
          </p>
        </div>

        {/* Info Box */}
        <div className="p-4 rounded-xl bg-surface border border-light">
          <div className="flex gap-3">
            <Shield className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-dark">
                {t('payouts.setup.secureTitle', 'Secure & Simple')}
              </p>
              <p className="text-xs text-muted">
                {t('payouts.setup.secureDesc', 'Your bank details are encrypted and stored securely. Payouts are processed every Monday via SEPA bank transfer.')}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && <Alert variant="error">{error}</Alert>}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-dark">
              {t('payouts.setup.ibanLabel', 'IBAN')} *
            </label>
            <Input
              value={iban}
              onChange={(e) => setIban(formatIban(e.target.value))}
              placeholder="FR76 1234 5678 9012 3456 7890 123"
              maxLength={33}
              className="font-mono"
              required
            />
            <p className="text-xs text-muted">
              {t('payouts.setup.ibanHint', 'French IBAN starting with FR')}
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-dark">
              {t('payouts.setup.holderLabel', 'Account Holder Name')} *
            </label>
            <Input
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              placeholder="Jean Dupont"
              required
            />
            <p className="text-xs text-muted">
              {t('payouts.setup.holderHint', 'Name as it appears on your bank account')}
            </p>
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full !rounded-lg !normal-case !tracking-normal"
            disabled={saveIbanMutation.isPending}
          >
            {saveIbanMutation.isPending ? (
              <span className="flex items-center justify-center gap-2">
                <Spinner className="w-4 h-4" />
                {t('common.saving', 'Saving...')}
              </span>
            ) : (
              t('payouts.setup.saveIban', 'Save Bank Details')
            )}
          </Button>
        </form>

        {/* Footer */}
        <p className="text-xs text-center text-muted">
          {t('payouts.setup.minimumNote', 'Minimum payout: €50. Payouts processed every Monday.')}
        </p>
      </Card>
    </div>
  );
}

export default PayoutSetup;
