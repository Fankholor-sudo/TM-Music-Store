require('dotenv').config();
const fs = require('node:fs');

const config = {
  whatsappNumber: process.env.WHATSAPPNUMBER,
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY,
  geoapifyKey: process.env.GEOAPIFY_KEY,
  doorDeliveryCost: Number(process.env.DOOR_DELIVERY_COST),
  pepStoreCost: Number(process.env.PEP_STORE_COST),
};

for (const [name, value] of Object.entries(config)) {
  if (!value) {
    throw new Error(`Missing .env value for ${name}`);
  }
}

fs.mkdirSync('src/environments', { recursive: true });
fs.writeFileSync(
  'src/environments/env.generated.ts',
  `export const env = ${JSON.stringify(config, null, 2)};\n`,
  'utf8'
);