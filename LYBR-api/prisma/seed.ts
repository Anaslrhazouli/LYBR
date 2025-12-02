import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Hash password for demo users
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create demo hosts
  const host1 = await prisma.user.upsert({
    where: { email: 'host1@lybr.com' },
    update: {},
    create: {
      email: 'host1@lybr.com',
      passwordHash: hashedPassword,
      name: 'Studio Owner Pro',
      role: UserRole.host,
      avatarUrl: 'https://i.pravatar.cc/150?u=host1',
    },
  });

  const host2 = await prisma.user.upsert({
    where: { email: 'host2@lybr.com' },
    update: {},
    create: {
      email: 'host2@lybr.com',
      passwordHash: hashedPassword,
      name: 'Sound Master',
      role: UserRole.host,
      avatarUrl: 'https://i.pravatar.cc/150?u=host2',
    },
  });

  const host3 = await prisma.user.upsert({
    where: { email: 'host3@lybr.com' },
    update: {},
    create: {
      email: 'host3@lybr.com',
      passwordHash: hashedPassword,
      name: 'Music Hub',
      role: UserRole.host,
      avatarUrl: 'https://i.pravatar.cc/150?u=host3',
    },
  });

  console.log('✅ Created 3 demo hosts');

  // Create demo artists
  await prisma.user.upsert({
    where: { email: 'artist1@lybr.com' },
    update: {},
    create: {
      email: 'artist1@lybr.com',
      passwordHash: hashedPassword,
      name: 'MC Flow',
      role: UserRole.artist,
      avatarUrl: 'https://i.pravatar.cc/150?u=artist1',
    },
  });

  await prisma.user.upsert({
    where: { email: 'artist2@lybr.com' },
    update: {},
    create: {
      email: 'artist2@lybr.com',
      passwordHash: hashedPassword,
      name: 'DJ Beats',
      role: UserRole.artist,
      avatarUrl: 'https://i.pravatar.cc/150?u=artist2',
    },
  });

  await prisma.user.upsert({
    where: { email: 'artist3@lybr.com' },
    update: {},
    create: {
      email: 'artist3@lybr.com',
      passwordHash: hashedPassword,
      name: 'Singer Sarah',
      role: UserRole.artist,
      avatarUrl: 'https://i.pravatar.cc/150?u=artist3',
    },
  });

  console.log('✅ Created 3 demo artists');

  // Create demo studios
  const studio1 = await prisma.studio.create({
    data: {
      name: 'Downtown Recording Studio',
      description:
        'Professional recording studio in the heart of downtown. Equipped with top-tier equipment, acoustic treatment, and a spacious live room.',
      priceHour: 75.0,
      address: {
        street: '123 Music Lane',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
        country: 'USA',
      },
      location: {
        latitude: 40.7589,
        longitude: -73.9851,
      },
      images: [
        'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800',
        'https://images.unsplash.com/photo-1519508234439-4f23643125c1?w=800',
      ],
      hostId: host1.id,
    },
  });

  const studio2 = await prisma.studio.create({
    data: {
      name: 'Sunset Sound Lab',
      description:
        'Boutique studio with vintage analog gear and modern digital capabilities. Perfect for indie artists and producers.',
      priceHour: 60.0,
      address: {
        street: '456 Harmony Blvd',
        city: 'Los Angeles',
        state: 'CA',
        zipCode: '90028',
        country: 'USA',
      },
      location: {
        latitude: 34.0928,
        longitude: -118.3287,
      },
      images: [
        'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=800',
      ],
      hostId: host2.id,
    },
  });

  const studio3 = await prisma.studio.create({
    data: {
      name: 'Hip Hop Haven',
      description:
        'Urban music production studio specializing in hip hop, R&B, and trap. State-of-the-art beat making station included.',
      priceHour: 50.0,
      address: {
        street: '789 Beat Street',
        city: 'Atlanta',
        state: 'GA',
        zipCode: '30303',
        country: 'USA',
      },
      location: {
        latitude: 33.749,
        longitude: -84.388,
      },
      images: [
        'https://images.unsplash.com/photo-1563330232-57114bb0823c?w=800',
        'https://images.unsplash.com/photo-1519508234439-4f23643125c1?w=800',
        'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800',
      ],
      hostId: host3.id,
    },
  });

  const studio4 = await prisma.studio.create({
    data: {
      name: 'Acoustic Paradise',
      description:
        'Cozy acoustic recording space perfect for singer-songwriters and small ensembles. Warm, natural sound.',
      priceHour: 40.0,
      address: {
        street: '321 Folk Road',
        city: 'Nashville',
        state: 'TN',
        zipCode: '37203',
        country: 'USA',
      },
      location: {
        latitude: 36.1627,
        longitude: -86.7816,
      },
      images: [
        'https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=800',
      ],
      hostId: host1.id,
    },
  });

  const studio5 = await prisma.studio.create({
    data: {
      name: 'Electronic Music Factory',
      description:
        'EDM production studio with extensive modular synth collection and professional mixing suite.',
      priceHour: 90.0,
      address: {
        street: '999 Synth Avenue',
        city: 'Miami',
        state: 'FL',
        zipCode: '33101',
        country: 'USA',
      },
      location: {
        latitude: 25.7617,
        longitude: -80.1918,
      },
      images: [
        'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?w=800',
        'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=800',
      ],
      hostId: host2.id,
    },
  });

  console.log('✅ Created 5 demo studios');

  // Create time slots for each studio
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const nextWeek = new Date(now);
  nextWeek.setDate(nextWeek.getDate() + 7);

  // Studio 1 slots
  await prisma.slot.createMany({
    data: [
      {
        studioId: studio1.id,
        start: new Date(tomorrow.setHours(10, 0, 0, 0)),
        end: new Date(tomorrow.setHours(13, 0, 0, 0)),
        isBooked: false,
      },
      {
        studioId: studio1.id,
        start: new Date(tomorrow.setHours(14, 0, 0, 0)),
        end: new Date(tomorrow.setHours(18, 0, 0, 0)),
        isBooked: false,
      },
      {
        studioId: studio1.id,
        start: new Date(nextWeek.setHours(10, 0, 0, 0)),
        end: new Date(nextWeek.setHours(14, 0, 0, 0)),
        isBooked: false,
      },
    ],
  });

  // Studio 2 slots
  const tomorrowStudio2 = new Date(now);
  tomorrowStudio2.setDate(tomorrowStudio2.getDate() + 1);

  await prisma.slot.createMany({
    data: [
      {
        studioId: studio2.id,
        start: new Date(tomorrowStudio2.setHours(9, 0, 0, 0)),
        end: new Date(tomorrowStudio2.setHours(12, 0, 0, 0)),
        isBooked: false,
      },
      {
        studioId: studio2.id,
        start: new Date(tomorrowStudio2.setHours(13, 0, 0, 0)),
        end: new Date(tomorrowStudio2.setHours(17, 0, 0, 0)),
        isBooked: false,
      },
    ],
  });

  // Studio 3 slots
  const day2 = new Date(now);
  day2.setDate(day2.getDate() + 2);

  await prisma.slot.createMany({
    data: [
      {
        studioId: studio3.id,
        start: new Date(day2.setHours(11, 0, 0, 0)),
        end: new Date(day2.setHours(15, 0, 0, 0)),
        isBooked: true,
      },
      {
        studioId: studio3.id,
        start: new Date(day2.setHours(16, 0, 0, 0)),
        end: new Date(day2.setHours(20, 0, 0, 0)),
        isBooked: false,
      },
    ],
  });

  // Studio 4 slots
  const day3 = new Date(now);
  day3.setDate(day3.getDate() + 3);

  await prisma.slot.createMany({
    data: [
      {
        studioId: studio4.id,
        start: new Date(day3.setHours(10, 0, 0, 0)),
        end: new Date(day3.setHours(13, 0, 0, 0)),
        isBooked: false,
      },
      {
        studioId: studio4.id,
        start: new Date(day3.setHours(15, 0, 0, 0)),
        end: new Date(day3.setHours(19, 0, 0, 0)),
        isBooked: false,
      },
    ],
  });

  // Studio 5 slots
  const day4 = new Date(now);
  day4.setDate(day4.getDate() + 4);

  await prisma.slot.createMany({
    data: [
      {
        studioId: studio5.id,
        start: new Date(day4.setHours(12, 0, 0, 0)),
        end: new Date(day4.setHours(16, 0, 0, 0)),
        isBooked: false,
      },
      {
        studioId: studio5.id,
        start: new Date(day4.setHours(17, 0, 0, 0)),
        end: new Date(day4.setHours(21, 0, 0, 0)),
        isBooked: false,
      },
    ],
  });

  console.log('✅ Created 13 demo time slots across studios');

  console.log('\n🎉 Seed completed successfully!');
  console.log('\nDemo Accounts (password: password123):');
  console.log('Hosts:');
  console.log('  - host1@lybr.com (2 studios)');
  console.log('  - host2@lybr.com (2 studios)');
  console.log('  - host3@lybr.com (1 studio)');
  console.log('\nArtists:');
  console.log('  - artist1@lybr.com');
  console.log('  - artist2@lybr.com');
  console.log('  - artist3@lybr.com');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
