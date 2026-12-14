// Seeds the six E5 guides into Postgres (run with DATABASE_URL set).
import { PrismaClient } from "@prisma/client";
import { seedGuides } from "../src/api/guides-seed.js";

const prisma = new PrismaClient();

for (const guide of seedGuides) {
  await prisma.guide.upsert({
    where: { id: guide.id },
    create: {
      id: guide.id,
      slug: guide.slug,
      title: guide.title,
      destination: guide.destination,
      summary: guide.summary,
      body: guide.body,
      status: guide.status,
      seeded: true,
      publishedAt: new Date(guide.publishedAt),
      places: {
        create: guide.places.map((place) => ({
          id: place.id,
          position: place.position,
          name: place.name,
          lat: place.lat,
          lng: place.lng,
          note: place.note,
        })),
      },
    },
    update: {
      title: guide.title,
      summary: guide.summary,
      body: guide.body,
      status: guide.status,
    },
  });
}

await prisma.$disconnect();
console.log(`Seeded ${seedGuides.length} guides.`);
