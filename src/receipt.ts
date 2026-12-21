export interface Receipt {
  name: string;
  session: string;
  date: string;
  time: string;
  location: string;
  code: string;
}

export function formatReceipt(receipt: Receipt): string {
  return [
    'AGENDA DE TALLERES · COMPROBANTE DE DEMO',
    '',
    receipt.session,
    `${receipt.date} de 2027 · ${receipt.time} (hora canaria)`,
    receipt.location,
    `Reserva: ${receipt.name} · 1 plaza`,
    '',
    `Código para cancelar: ${receipt.code}`,
    'Guarda este código en privado. Solo funciona en el navegador de la reserva.',
    'Datos ficticios. No es una entrada válida para un evento real.',
    '',
  ].join('\n');
}

export function downloadReceipt(receipt: Receipt): void {
  const blob = new Blob([formatReceipt(receipt)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'comprobante-agenda-talleres.txt';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
