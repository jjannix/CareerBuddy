export interface TransferRecord {
  id: string;
  seasonId: string;
  direction: 'IN' | 'OUT';
  type: 'PERMANENT' | 'FREE' | 'LOAN' | 'LOAN_RETURN' | 'RELEASE';
  fee: number;
  addOns: number;
}

export interface InstallmentRecord {
  transferId: string;
  amount: number;
  paid: boolean;
}

export function calculateTransferSummary(
  transfers: readonly TransferRecord[],
  installments: readonly InstallmentRecord[],
  seasonId: string,
) {
  const selected = transfers.filter(
    (transfer) => transfer.seasonId === seasonId,
  );
  const transferIds = new Set(selected.map((transfer) => transfer.id));
  const spending = selected
    .filter((transfer) => transfer.direction === 'IN')
    .reduce((sum, transfer) => sum + transfer.fee + transfer.addOns, 0);
  const income = selected
    .filter((transfer) => transfer.direction === 'OUT')
    .reduce((sum, transfer) => sum + transfer.fee + transfer.addOns, 0);
  const outstandingInstallments = installments
    .filter(
      (installment) =>
        transferIds.has(installment.transferId) && !installment.paid,
    )
    .reduce((sum, installment) => sum + installment.amount, 0);

  return {
    incoming: selected.filter((transfer) => transfer.direction === 'IN').length,
    outgoing: selected.filter((transfer) => transfer.direction === 'OUT')
      .length,
    spending,
    income,
    netSpend: spending - income,
    outstandingInstallments,
  };
}
