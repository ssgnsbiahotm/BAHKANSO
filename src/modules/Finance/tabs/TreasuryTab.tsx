import { useState } from 'react';
import { CreditCard, Wallet, List, Plus, Trash2, Edit2, Eye, ArrowUp, ArrowDown } from 'lucide-react';
import { KpiCard } from '@/components/ui/KpiCard';
import { Modal } from '@/components/ui/Modal';
import { ValidatedForm } from '@/components/ui/ValidatedForm';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { z } from 'zod';
import type { Transaction } from '@/lib/types';
import { logAudit } from '@/lib/types';
import { useTreasuryTransactions } from '@/modules/Finance/hooks/useFinanceData';
import { RotatingCard } from '@/components/ui/RotatingCard';
import { formatCurrency, formatDate } from '@/lib/format';

interface TreasuryTabProps {
  treasuryData: ReturnType<typeof useTreasuryTransactions>;
}

const transactionSchema = z.object({
  reference: z.string().min(1, 'Référence obligatoire'),
  type: z.string().min(1, 'Type obligatoire'),
  amount: z.number().positive('Montant doit être positif'),
  currency: z.string().min(1, 'Devise obligatoire'),
  direction: z.enum(['entrée', 'sortie']),
  bank_account_id: z.string().nullable(),
  cash_account_id: z.string().nullable(),
  description: z.string().nullable(),
  transaction_date: z.string().min(1, 'Date obligatoire'),
  site_id: z.string().nullable(),
});

interface TransactionFormValues {
  reference: string;
  type: string;
  amount: number;
  currency: string;
  direction: 'entrée' | 'sortie';
  bank_account_id: string | null;
  cash_account_id: string | null;
  description: string | null;
  transaction_date: string;
  site_id: string | null;
}

const DIRECTION_LABELS: Record<string, string> = {
  entrée: 'Entrée',
  sortie: 'Sortie',
};

const DIRECTION_COLORS: Record<string, string> = {
  entrée: 'text-green-700 bg-green-50',
  sortie: 'text-amber-700 bg-amber-50',
};

const TransactionCardFront = ({ transaction, onEdit, onDelete, onView }: {
  transaction: Transaction;
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
}) => {
  const isIncome = transaction.direction === 'entrée';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', height: '100%' }}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate overflow-hidden">{transaction.description || transaction.reference || 'Opération'}</p>
          <p className="text-xs text-muted truncate overflow-hidden">{transaction.reference ?? '—'}</p>
        </div>
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${DIRECTION_COLORS[transaction.direction]} flex-shrink-0`}>
          {isIncome ? <ArrowUp size={10} className="inline" /> : <ArrowDown size={10} className="inline" />}
          {DIRECTION_LABELS[transaction.direction] ?? transaction.direction}
        </span>
      </div>
      <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-100">
        <span className="text-xs text-muted capitalize">{transaction.type}</span>
        <div className="text-right min-w-0">
          <p className={`text-lg font-bold truncate overflow-hidden ${isIncome ? 'text-green-700' : 'text-amber-700'}`}>
            {formatCurrency(transaction.amount)}
          </p>
          <p className="text-xs text-muted truncate overflow-hidden">{formatDate(transaction.transaction_date)}</p>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-1 pt-2 border-t border-slate-100">
        <button
          onClick={onView}
          className="text-xs text-muted hover:text-secondary flex items-center gap-1 px-2 py-1 bg-surface/90 hover:bg-surface-hover rounded border border-default"
          aria-label="Voir les détails"
        >
          <Eye size={12} /> Détail
        </button>
        <div className="flex items-center gap-1">
          <button
            onClick={onEdit}
            className="text-xs text-muted hover:text-green-700 flex items-center gap-1 px-2 py-1 bg-surface/90 hover:bg-green-50 rounded border border-default"
            aria-label="Modifier"
          >
            <Edit2 size={12} />
          </button>
          <button
            onClick={onDelete}
            className="text-xs text-muted hover:text-red-700 flex items-center gap-1 px-2 py-1 bg-surface/90 hover:bg-red-50 rounded border border-default"
            aria-label="Supprimer"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </div>
  );
};

const TransactionCardBack = ({ transaction, onClose, onEdit, onDelete }: { transaction: Transaction; onClose: () => void; onEdit: () => void; onDelete: () => void }) => {
  const isIncome = transaction.direction === 'entrée';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', height: '100%', paddingBottom: '3rem', overflow: 'auto' }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold truncate overflow-hidden">{transaction.description || transaction.reference || 'Opération'}</h3>
          <p className="text-xs text-muted truncate overflow-hidden">{transaction.reference ?? '—'}</p>
        </div>
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${DIRECTION_COLORS[transaction.direction]} flex-shrink-0`}>
          {isIncome ? <ArrowUp size={10} className="inline" /> : <ArrowDown size={10} className="inline" />}
          {DIRECTION_LABELS[transaction.direction] ?? transaction.direction}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-muted">Type</p>
          <p className="font-medium capitalize">{transaction.type}</p>
        </div>
        <div className="min-w-0">
          <p className="text-muted">Montant</p>
          <p className={`font-bold truncate overflow-hidden ${isIncome ? 'text-green-700' : 'text-amber-700'}`}>{formatCurrency(transaction.amount)}</p>
        </div>
        <div>
          <p className="text-muted">Devise</p>
          <p className="font-medium">{transaction.currency}</p>
        </div>
        <div>
          <p className="text-muted">Date</p>
          <p className="font-medium">{formatDate(transaction.transaction_date)}</p>
        </div>
        <div>
          <p className="text-muted">Compte Banque</p>
          <p className="font-medium">{transaction.bank_account_id ?? '—'}</p>
        </div>
        <div>
          <p className="text-muted">Compte Caisse</p>
          <p className="font-medium">{transaction.cash_account_id ?? '—'}</p>
        </div>
      </div>
      {transaction.description && (
        <div>
          <p className="text-muted text-sm">Description</p>
          <p className="text-sm">{transaction.description}</p>
        </div>
      )}
      <div className="mt-auto flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button
          onClick={onEdit}
          className="px-3 py-1.5 text-sm text-green-600 hover:bg-green-50 rounded-lg flex items-center gap-1"
        >
          <Edit2 size={14} /> Modifier
        </button>
        <button
          onClick={onDelete}
          className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-1"
        >
          <Trash2 size={14} /> Supprimer
        </button>
        <button
          onClick={onClose}
          className="px-3 py-1.5 text-sm text-secondary hover:bg-surface-hover rounded-lg"
        >
          Retour
        </button>
      </div>
    </div>
  );
};

export const TreasuryTab = ({ treasuryData }: TreasuryTabProps) => {
  const { data, loading, error, refetch } = treasuryData;
  const { executeAction, loading: actionLoading } = useAsyncAction();
  const { appUser } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);

  const form = ValidatedForm<TransactionFormValues>({
    schema: transactionSchema,
    defaultValues: {
      reference: '',
      type: '',
      amount: 0,
      currency: 'FCFA',
      direction: 'entrée',
      bank_account_id: null,
      cash_account_id: null,
      description: null,
      transaction_date: new Date().toISOString().slice(0, 16),
      site_id: null,
    },
    onSubmit: async (values) => {
      await executeAction(async () => {
        const transactionData = {
          reference: values.reference,
          type: values.type,
          amount: values.amount,
          currency: values.currency,
          direction: values.direction,
          bank_account_id: values.bank_account_id,
          cash_account_id: values.cash_account_id,
          description: values.description,
          transaction_date: values.transaction_date,
          site_id: values.site_id ?? appUser?.site_id ?? null,
        };

        if (editingTransaction) {
          const { error: updateError } = await supabase
            .from('transactions')
            .update(transactionData)
            .eq('id', editingTransaction.id);
          if (updateError) throw updateError;
        } else {
          const { error: insertError } = await supabase
            .from('transactions')
            .insert([transactionData]);
          if (insertError) throw insertError;
        }
      }, {
        successMessage: editingTransaction ? 'Opération mise à jour' : 'Opération créée avec succès',
        errorMessage: editingTransaction ? 'Échec de la mise à jour' : 'Échec de la création',
        onSuccess: () => {
          setModalOpen(false);
          setEditingTransaction(null);
          refetch();
        },
      });
    },
  });

  const handleNewTransaction = () => {
    form.resetForm();
    setEditingTransaction(null);
    setModalOpen(true);
  };

  const handleEdit = (transaction: Transaction) => {
    form.setFieldValues({
      reference: transaction.reference ?? '',
      type: transaction.type,
      amount: transaction.amount,
      currency: transaction.currency,
      direction: transaction.direction as TransactionFormValues['direction'],
      bank_account_id: transaction.bank_account_id ?? null,
      cash_account_id: transaction.cash_account_id ?? null,
      description: transaction.description ?? null,
      transaction_date: transaction.transaction_date ? transaction.transaction_date.slice(0, 16) : new Date().toISOString().slice(0, 16),
      site_id: transaction.site_id ?? null,
    });
    setEditingTransaction(transaction);
    setModalOpen(true);
  };

  const handleDelete = (transaction: Transaction) => {
    setDeletingTransaction(transaction);
  };

  const confirmDelete = async () => {
    if (!deletingTransaction) return;
    try {
      await executeAction(async () => {
        const { error: deleteError } = await supabase
          .from('transactions')
          .delete()
          .eq('id', deletingTransaction.id);
        if (deleteError) throw deleteError;

        await logAudit(
          appUser?.name || 'Système',
          'DELETE',
          'transaction',
          deletingTransaction.id,
          `Suppression de la transaction "${deletingTransaction.description || deletingTransaction.reference}"`,
        );
      }, {
        successMessage: 'Opération supprimée',
        errorMessage: 'Échec de la suppression',
        onSuccess: () => {
          refetch();
        },
      });
    } finally {
      setDeletingTransaction(null);
    }
  };

  if (loading) return <div className="text-center py-10">Chargement...</div>;
  if (error) return <div className="text-center py-10 text-red-500">Erreur lors du chargement des données</div>;

  const rows = data ?? [];

  const solde = rows.reduce((sum, t) => sum + (t.direction === 'entrée' ? t.amount : -t.amount), 0);
  const entrees = rows.filter(t => t.direction === 'entrée').reduce((sum, t) => sum + t.amount, 0);
  const sorties = rows.filter(t => t.direction === 'sortie').reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Solde Total" value={formatCurrency(solde)} icon={<Wallet size={20} />} trend={{ value: solde >= 0 ? '+' : '', positive: solde >= 0 }} />
        <KpiCard label="Entrées" value={formatCurrency(entrees)} icon={<ArrowUp size={20} />} trend={{ value: '+', positive: true }} />
        <KpiCard label="Sorties" value={formatCurrency(sorties)} icon={<ArrowDown size={20} />} trend={{ value: '-', positive: false }} />
        <KpiCard label="Transactions" value={String(rows.length)} icon={<List size={20} />} />
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
        <p className="text-sm text-amber-800">
          💡 La Trésorerie agrège automatiquement les recettes (Ventes), dépenses (Dépenses) et financements (Financements). Utilisez ce formulaire UNIQUEMENT pour les virements internes et frais bancaires.
        </p>
      </div>

      <div className="flex items-start gap-3">
        <div>
          <button
            onClick={handleNewTransaction}
            disabled={actionLoading || form.isSubmitting}
            className="bg-brand-700 text-white px-4 py-2 rounded-lg hover:bg-brand-800 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Plus size={16} /> Nouveau mouvement interne
          </button>
        </div>
        <p className="text-xs text-muted mt-1 leading-relaxed">Virement entre comptes ou frais bancaires.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 finance-card-grid">
        {rows.map((transaction) => (
          <RotatingCard
            key={transaction.id}
            className="min-w-0 w-full"
            flipLabel="Détail"
            backLabel="Retour"
            front={<TransactionCardFront transaction={transaction} onEdit={() => handleEdit(transaction)} onDelete={() => handleDelete(transaction)} onView={() => handleEdit(transaction)} />}
            back={<TransactionCardBack transaction={transaction} onClose={() => {}} onEdit={() => handleEdit(transaction)} onDelete={() => handleDelete(transaction)} />}
          />
        ))}
      </div>

      {rows.length === 0 && (
        <div className="text-center py-12 text-muted">
          <CreditCard size={48} className="mx-auto mb-4 text-slate-300" />
          <p className="text-lg font-medium">Aucune opération</p>
          <p className="text-sm">Cliquez sur « Nouvelle opération » pour commencer</p>
        </div>
      )}

      {/* Modal création/édition */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTransaction(null); }}
        title={editingTransaction ? 'Modifier l\'opération' : 'Nouvelle opération de trésorerie'}
        size="md"
      >
        <form onSubmit={form.handleSubmit} className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto space-y-4">
            <div>
              <label className="block text-xs font-medium text-secondary mb-1">Référence *</label>
              <input
                type="text"
                value={form.values.reference}
                onChange={(e) => form.setFieldValue('reference', e.target.value)}
                className="form-input w-full"
                placeholder="OP-2024-0001"
              />
              {form.errors.reference && <p className="text-xs text-red-500 mt-1">{form.errors.reference}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-secondary mb-1">Type *</label>
                <select
                  value={form.values.type}
                  onChange={(e) => form.setFieldValue('type', e.target.value)}
                  className="form-input w-full"
                >
                  <option value="transfer_bank_to_cash">Virement banque → caisse</option>
                  <option value="transfer_cash_to_bank">Virement caisse → banque</option>
                  <option value="bank_fees">Frais bancaires</option>
                </select>
                {form.errors.type && <p className="text-xs text-red-500 mt-1">{form.errors.type}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-1">Direction *</label>
                <select
                  value={form.values.direction}
                  onChange={(e) => form.setFieldValue('direction', e.target.value as 'entrée' | 'sortie')}
                  className="form-input w-full"
                >
                  <option value="entrée">Entrée</option>
                  <option value="sortie">Sortie</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-secondary mb-1">Montant *</label>
                <input
                  type="number"
                  value={form.values.amount}
                  onChange={(e) => form.setFieldValue('amount', parseFloat(e.target.value) || 0)}
                  className="form-input w-full"
                  placeholder="0"
                />
                {form.errors.amount && <p className="text-xs text-red-500 mt-1">{form.errors.amount}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-1">Devise *</label>
                <input
                  type="text"
                  value={form.values.currency}
                  onChange={(e) => form.setFieldValue('currency', e.target.value)}
                  className="form-input w-full"
                  placeholder="FCFA"
                />
                {form.errors.currency && <p className="text-xs text-red-500 mt-1">{form.errors.currency}</p>}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1">Compte Banque</label>
              <input
                type="text"
                value={form.values.bank_account_id ?? ''}
                onChange={(e) => form.setFieldValue('bank_account_id', e.target.value || null)}
                className="form-input w-full"
                placeholder="ID du compte bancaire"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1">Compte Caisse</label>
              <input
                type="text"
                value={form.values.cash_account_id ?? ''}
                onChange={(e) => form.setFieldValue('cash_account_id', e.target.value || null)}
                className="form-input w-full"
                placeholder="ID de la caisse"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1">Description</label>
              <input
                type="text"
                value={form.values.description ?? ''}
                onChange={(e) => form.setFieldValue('description', e.target.value || null)}
                className="form-input w-full"
                placeholder="Libellé de l'opération"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1">Date *</label>
              <input
                type="datetime-local"
                value={form.values.transaction_date}
                onChange={(e) => form.setFieldValue('transaction_date', e.target.value)}
                className="form-input w-full"
              />
              {form.errors.transaction_date && <p className="text-xs text-red-500 mt-1">{form.errors.transaction_date}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1">Site</label>
              <input
                type="text"
                value={form.values.site_id ?? appUser?.site_id ?? ''}
                readOnly
                disabled
                className="form-input w-full bg-surface-hover cursor-not-allowed text-secondary"
                title="Site déterminé automatiquement depuis votre session"
              />
            </div>
          </div>
          <div className="shrink-0 border-t pt-4 mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => { setModalOpen(false); setEditingTransaction(null); }}
              className="px-4 py-2 text-sm text-secondary hover:bg-surface-hover rounded-lg"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!form.isValid || form.isSubmitting}
              className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50"
            >
              {form.isSubmitting ? 'Enregistrement...' : (editingTransaction ? 'Mettre à jour' : 'Créer l\'opération')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal confirmation suppression */}
      {deletingTransaction && (
        <Modal
          open={true}
          onClose={() => setDeletingTransaction(null)}
          title="Confirmer la suppression"
          size="sm"
        >
          <p className="text-sm text-secondary mb-4">
            Supprimer l'opération <strong>{deletingTransaction.description || deletingTransaction.reference || 'Opération'}</strong> ({deletingTransaction.reference ?? '—'}) ?
          </p>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setDeletingTransaction(null)}
              className="px-4 py-2 text-sm text-secondary hover:bg-surface-hover rounded-lg"
            >
              Annuler
            </button>
            <button
              onClick={confirmDelete}
              disabled={actionLoading}
              className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              Supprimer
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};