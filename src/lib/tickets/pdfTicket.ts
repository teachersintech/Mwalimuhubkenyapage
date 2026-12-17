import QRCode from 'qrcode';
import type { MemberTicketRow } from '../supabase/database.ts';
import type { Locale } from '../../types/database.ts';

export function buildTicketQrPayload(ticketCode: string, qrToken?: string): string {
  const cleanCode = ticketCode.trim();
  const cleanToken = qrToken?.trim();
  return cleanToken ? `MHK1|${cleanCode}|${cleanToken}` : cleanCode;
}

export async function generateTicketQrDataUrl(
  ticketCode: string,
  qrToken?: string,
): Promise<string> {
  const payload = buildTicketQrPayload(ticketCode, qrToken);
  return QRCode.toDataURL(payload, {
    width: 240,
    margin: 1,
    color: {
      dark: '#102B55',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}

export async function buildTicketPdfBytes(
  ticket: MemberTicketRow,
  locale: Locale = 'en',
): Promise<Uint8Array> {
  const [{ jsPDF }, qrDataUrl] = await Promise.all([
    import('jspdf'),
    generateTicketQrDataUrl(ticket.ticketCode, ticket.qrToken),
  ]);

  const isSw = locale === 'sw';
  const eventTitle = isSw
    ? ticket.eventTitleSw || ticket.eventTitleEn || 'Tukio la Mwalimu Hub Kenya'
    : ticket.eventTitleEn || ticket.eventTitleSw || 'Mwalimu Hub Kenya Event';
  const eventVenue = isSw
    ? ticket.eventVenueSw || ticket.eventVenueEn || 'Itatangazwa'
    : ticket.eventVenueEn || ticket.eventVenueSw || 'Venue TBA';
  const eventDate = ticket.eventStartAt
    ? new Date(ticket.eventStartAt).toLocaleString(isSw ? 'sw-KE' : 'en-KE', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : isSw
      ? 'Tarehe itathibitishwa'
      : 'Date TBA';

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [210, 108],
  });

  // Top dark navy header band
  doc.setFillColor(16, 43, 85);
  doc.rect(0, 0, 210, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('MWALIMU HUB KENYA', 14, 10.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    isSw
      ? 'TIKETI RASMI YA KIDIJITALI · OFFICIAL DIGITAL EVENT PASS'
      : 'OFFICIAL DIGITAL EVENT TICKET · REIMAGINING THE FUTURE OF EDUCATION',
    14,
    16.5,
  );

  // Subtle border around ticket body
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.rect(6, 26, 198, 76);

  // Dashed tear-off divider before QR panel
  doc.setDrawColor(148, 163, 184);
  doc.line(146, 29, 146, 99);

  // Category eyebrow
  doc.setTextColor(37, 99, 235);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    `${ticket.ticketCategory.toUpperCase()}  ·  ${ticket.paymentStatus.toUpperCase()}`,
    14,
    36,
  );

  // Event Title (wrapped cleanly)
  doc.setTextColor(16, 43, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(eventTitle, 124);
  doc.text(titleLines.slice(0, 2), 14, 44);

  // Date & Venue
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`${isSw ? 'Tarehe:' : 'Date:'} ${eventDate}`, 14, 60);
  const venueLines = doc.splitTextToSize(
    `${isSw ? 'Mahali:' : 'Venue:'} ${eventVenue}`,
    124,
  );
  doc.text(venueLines.slice(0, 2), 14, 66);

  // Attendee & Identifier grid
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(isSw ? 'MSHIRIKI / ATTENDEE' : 'ATTENDEE', 14, 79);
  doc.text(isSw ? 'NAMBARI YA TIKETI / TICKET ID' : 'TICKET IDENTIFIER', 82, 79);

  doc.setTextColor(16, 43, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(ticket.attendeeName.slice(0, 34), 14, 85);
  doc.setFont('courier', 'bold');
  doc.text(ticket.ticketCode, 82, 85);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  const tokenPreview = ticket.qrToken
    ? `Token: ${ticket.qrToken.slice(0, 12)}...${ticket.qrToken.slice(-6)}`
    : 'Verified member pass';
  doc.text(
    `${tokenPreview}  ·  ${isSw ? 'Onyesha msimbo wa QR langoni' : 'Present this QR ticket at check-in'}`,
    14,
    95,
  );

  // QR Code Image on the right panel
  doc.addImage(qrDataUrl, 'PNG', 155, 33, 42, 42);

  doc.setTextColor(16, 43, 85);
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.text(ticket.ticketCode, 176, 82, { align: 'center' });

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(
    isSw ? 'Uhakiki wa Tukio' : 'Scan for Check-In',
    176,
    88,
    { align: 'center' },
  );

  const arrayBuffer = doc.output('arraybuffer');
  return new Uint8Array(arrayBuffer);
}

export async function downloadTicketPdf(
  ticket: MemberTicketRow,
  locale: Locale = 'en',
): Promise<void> {
  const bytes = await buildTicketPdfBytes(ticket, locale);
  const pdfCopy = new Uint8Array(bytes.byteLength);
  pdfCopy.set(bytes);
  const blob = new Blob([pdfCopy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `mwalimu-hub-ticket-${ticket.ticketCode.toLowerCase()}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
