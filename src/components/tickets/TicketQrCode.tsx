import { useEffect, useState } from 'react';
import { generateTicketQrDataUrl } from '../../lib/tickets/pdfTicket.ts';

interface TicketQrCodeProps {
  ticketCode: string;
  qrToken?: string;
  size?: number;
}

export function TicketQrCode({ ticketCode, qrToken, size = 128 }: TicketQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    generateTicketQrDataUrl(ticketCode, qrToken)
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [ticketCode, qrToken]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="bg-white border border-slate-200 rounded-lg flex items-center justify-center text-[10px] font-mono text-[#64748B] shrink-0"
      >
        {ticketCode}
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={`QR ticket verification pass for ${ticketCode}`}
      className="bg-white p-1.5 rounded-lg border border-slate-200 shrink-0 block"
    />
  );
}
