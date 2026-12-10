export const WHATSAPP_NUMBER = '92320947334';
export const WHATSAPP_DISPLAY = '+92 320 947334';
export const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;

export const PAKISTAN_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Gujranwala',
  'Faisalabad',
  'Multan',
  'Sialkot',
  'Peshawar',
  'Quetta',
  'Gujrat',
  'Bahawalpur',
  'Sargodha',
  'Abbottabad',
  'Hyderabad',
];

export function formatPKR(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function discountPercent(original: number, sale: number): number {
  if (!original || sale >= original) return 0;
  return Math.round(((original - sale) / original) * 100);
}

export function buildWhatsAppOrderUrl(params: {
  customerName: string;
  orderNumber: string;
  items: Array<{
    productName: string;
    size: number;
    color: string;
    quantity: number;
    unitPrice: number;
  }>;
  totalAmount: number;
  paymentMethod: string;
  address: string;
  city: string;
}): string {
  const lines = [
    `Assalam-o-Alaikum Smart Lady! I would like to confirm my order:`,
    ``,
    `*Order ID:* ${params.orderNumber}`,
    `*Customer:* ${params.customerName}`,
    `*Payment Method:* ${params.paymentMethod}`,
    `*Delivery Address:* ${params.address}, ${params.city}`,
    ``,
    `*Items Ordered:*`,
    ...params.items.map(
      (item, idx) =>
        `${idx + 1}. ${item.productName} | Size: EU ${item.size} | Color: ${item.color} | Qty: ${item.quantity} (${formatPKR(
          item.unitPrice * item.quantity
        )})`
    ),
    ``,
    `*Total Amount:* ${formatPKR(params.totalAmount)}`,
    ``,
    `Please verify my payment and share dispatch updates. Thank you!`,
  ];
  return `${WHATSAPP_LINK}?text=${encodeURIComponent(lines.join('\n'))}`;
}
