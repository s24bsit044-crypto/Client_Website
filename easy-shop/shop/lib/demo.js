const svgPlaceholder = (label, bg, fg) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="${bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,sans-serif" font-size="32" font-weight="600" fill="${fg}">${label}</text></svg>`
  )}`;

export const DEMO_SETTINGS = {
  business_name: 'Easy Shop (Preview)',
  phone: '+92 300 0000000',
  whatsapp: '923000000000',
};

export const DEMO_PRODUCTS = [
  {
    id: 'demo-1',
    name: 'Wireless Earbuds Pro',
    description: 'Sample preview item. Connect Supabase in .env.local to manage real products.',
    price: 4500,
    image_url: svgPlaceholder('Wireless Earbuds', '#f0fdfa', '#0f766e'),
    in_stock: true,
  },
  {
    id: 'demo-2',
    name: 'Minimalist Leather Wallet',
    description: 'Sample preview item. Connect Supabase in .env.local to manage real products.',
    price: 2200,
    image_url: svgPlaceholder('Leather Wallet', '#f8fafc', '#334155'),
    in_stock: true,
  },
  {
    id: 'demo-3',
    name: 'Insulated Steel Bottle',
    description: 'Sample preview item. Connect Supabase in .env.local to manage real products.',
    price: 1850,
    image_url: svgPlaceholder('Steel Bottle', '#ecfeff', '#0e7490'),
    in_stock: false,
  },
];

export const DEMO_ORDERS = [
  {
    id: 'ord-demo-1',
    order_number: 1001,
    product_name: 'Wireless Earbuds Pro',
    quantity: 1,
    total: 4500,
    customer_name: 'Ali Khan',
    phone: '+92 300 1112233',
    address: 'House 12, Block B, Gulberg, Lahore',
    status: 'Pending',
    created_at: '2026-11-26T10:30:00.000Z',
  },
  {
    id: 'ord-demo-2',
    order_number: 1002,
    product_name: 'Minimalist Leather Wallet',
    quantity: 2,
    total: 4400,
    customer_name: 'Sara Ahmed',
    phone: '+92 321 4445566',
    address: 'Flat 4B, Clifton Block 5, Karachi',
    status: 'Confirmed',
    created_at: '2026-11-25T15:15:00.000Z',
  },
];
