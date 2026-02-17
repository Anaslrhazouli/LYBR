/**
 * Re-geocode all studio addresses using MapTiler Geocoding API.
 * Updates the `location` field with accurate { lat, lng } coordinates.
 *
 * Usage: npx ts-node prisma/geocode-studios.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const MAPTILER_KEY = 'Y8BfEmShFf2LuO7I1ik5';

interface Address {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  zip?: string;
  country?: string;
}

async function geocode(addressString: string): Promise<{ lat: number; lng: number } | null> {
  const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(addressString)}.json?key=${MAPTILER_KEY}&limit=1&country=fr&types=address`;
  const res = await fetch(url);
  const data = await res.json();

  if (data.features?.length > 0) {
    const [lng, lat] = data.features[0].geometry.coordinates;
    return { lat, lng };
  }
  return null;
}

async function main() {
  const studios = await prisma.studio.findMany({
    select: { id: true, name: true, address: true, location: true },
  });

  console.log(`📍 Found ${studios.length} studios to geocode\n`);

  let updated = 0;
  let failed = 0;

  for (const studio of studios) {
    const addr = (studio.address || {}) as Address;
    const parts = [
      addr.street,
      addr.city,
      addr.zipCode || addr.zip,
      addr.country,
    ].filter(Boolean);

    if (parts.length === 0) {
      console.log(`⏭️  ${studio.name} — no address, skipped`);
      failed++;
      continue;
    }

    const addressString = parts.join(', ');
    const coords = await geocode(addressString);

    if (coords) {
      await prisma.studio.update({
        where: { id: studio.id },
        data: {
          location: { lat: coords.lat, lng: coords.lng, address: addressString },
        },
      });
      console.log(`✅ ${studio.name} — ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)} (${addressString})`);
      updated++;
    } else {
      console.log(`❌ ${studio.name} — geocoding failed for "${addressString}"`);
      failed++;
    }

    // Rate limit: 100ms between calls
    await new Promise((r) => setTimeout(r, 100));
  }

  console.log(`\n📊 Done: ${updated} updated, ${failed} failed/skipped`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
