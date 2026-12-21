const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get(
  "SUPABASE_SERVICE_ROLE_KEY",
)!;

const SITE_URL = "https://www.musohive.co.za";

type Product = {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string;
  price: number;
  image_url: string;
  additional_images: string[] | null;
  availability: string;
  category: { name: string } | null;
};

function escapeXml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function mapAvailability(value: string): string {
  const normalized = value.trim().toLowerCase();

  if (normalized === "in stock") return "in_stock";
  if (normalized === "out of stock") return "out_of_stock";

  throw new Error(`Unsupported product availability: "${value}"`);
}

function formatPrice(value: number): string {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`Invalid product price: "${value}"`);
  }

  return `${value.toFixed(2)} ZAR`;
}

function createItem(product: Product): string | null {
  const name = product.name?.trim();
  const slug = product.slug?.trim();
  const description = product.description?.trim();
  const imageUrl = product.image_url?.trim();

  // Skip products missing essential Google Merchant fields.
  if (!name || !slug || !description || !imageUrl) {
    console.warn(`Skipping product ${product.id}: missing required data.`);
    return null;
  }

  if (!isHttpUrl(imageUrl)) {
    console.warn(`Skipping product ${product.id}: invalid image URL.`);
    return null;
  }

  const productUrl =
    `${SITE_URL}/products/${encodeURIComponent(slug)}`;

  const additionalImages = (product.additional_images ?? [])
    .filter((url) => typeof url === "string" && isHttpUrl(url.trim()))
    .map(
      (url) =>
        `<g:additional_image_link>${escapeXml(url.trim())}</g:additional_image_link>`,
    )
    .join("\n");

  const brand = product.brand?.trim()
    ? `<g:brand>${escapeXml(product.brand.trim())}</g:brand>`
    : "";

  const productType = product.category?.name?.trim()
    ? `<g:product_type>${escapeXml(product.category.name.trim())}</g:product_type>`
    : "";

  return `
    <item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:title>${escapeXml(name)}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(imageUrl)}</g:image_link>
      ${additionalImages}
      <g:availability>${mapAvailability(product.availability)}</g:availability>
      <g:price>${formatPrice(Number(product.price))}</g:price>
      <g:condition>new</g:condition>
      ${brand}
      ${productType}
    </item>
  `;
}

Deno.serve(async () => {
  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Missing Supabase environment configuration.");
    }

    const query = new URLSearchParams({
      select:
        "id,name,slug,brand,description,price,image_url,additional_images,availability,category:categories(name)",
      published: "eq.true",
      order: "featured.desc,name.asc",
    });

    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/products?${query.toString()}`,
      {
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        },
      },
    );

    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Supabase query failed: ${details}`);
    }

    const products = (await response.json()) as Product[];

    const items = products
      .map(createItem)
      .filter((item): item is string => item !== null)
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>MusoHive Product Feed</title>
    <link>${SITE_URL}</link>
    <description>Music and audio accessories from MusoHive South Africa.</description>
    ${items}
  </channel>
</rss>`;

    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (error) {
    console.error("Google Merchant feed error:", error);

    return new Response(
      "Unable to generate the Google Merchant product feed.",
      {
        status: 500,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
        },
      },
    );
  }
});
