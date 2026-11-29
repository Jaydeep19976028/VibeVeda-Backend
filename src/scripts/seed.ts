import { randomUUID } from "node:crypto";
import { prisma } from "../config/prisma.js";
import { hashPassword } from "../services/auth.service.js";

type SeedCategory = {
  name: string;
  description: string;
  color: string;
};

type SeedProduct = {
  name: string;
  category: string;
  price: number;
  stock: number;
  sold: number;
  images: { url: string; altText: string }[];
};

const ADMIN_EMAIL = "admin@vibeveda.com";
const ADMIN_PASSWORD = "admin123";

const categories: SeedCategory[] = [
  {
    name: "Dhoop Sticks",
    description: "100% bamboo-free, charcoal-free hand-rolled dhoop sticks",
    color: "#14341f",
  },
  {
    name: "Vedic Ghee",
    description: "A2 hand-churned bilona ghee from indigenous Gir cows",
    color: "#c8801a",
  },
  {
    name: "Sambrani & Loban",
    description: "Pure benzoin resin cups and havan sambrani cones",
    color: "#5f8a75",
  },
  {
    name: "Wellness Blends",
    description: "Adaptogenic, caffeine-free ayurvedic incense blends",
    color: "#123b5c",
  },
];

const products: SeedProduct[] = [
  {
    name: "Mogra Natural Dhoop",
    category: "Dhoop Sticks",
    price: 299,
    stock: 120,
    sold: 482,
    images: [
      { url: "/assets/images/mogra-dhoop.png", altText: "Mogra Natural Dhoop pack" },
    ],
  },
  {
    name: "Bilona Gir Cow Ghee",
    category: "Vedic Ghee",
    price: 950,
    stock: 60,
    sold: 210,
    images: [
      { url: "/assets/images/bilona-ghee.png", altText: "Bilona Gir Cow Ghee jar" },
    ],
  },
  {
    name: "Golden Champa Dhoop",
    category: "Dhoop Sticks",
    price: 299,
    stock: 240,
    sold: 184,
    images: [
      { url: "/assets/images/champa-dhoop.png", altText: "Golden Champa Dhoop pack" },
    ],
  },
  {
    name: "Cultured Bilona Ghee",
    category: "Vedic Ghee",
    price: 1150,
    stock: 40,
    sold: 96,
    images: [
      { url: "/assets/images/cultured-ghee.png", altText: "Cultured Bilona Ghee jar" },
    ],
  },
  {
    name: "Loban Sambrani Cups",
    category: "Sambrani & Loban",
    price: 249,
    stock: 80,
    sold: 64,
    images: [],
  },
  {
    name: "Havan Gold Sambrani Cones",
    category: "Sambrani & Loban",
    price: 279,
    stock: 100,
    sold: 58,
    images: [],
  },
  {
    name: "Brahmi Calm Wellness Blend",
    category: "Wellness Blends",
    price: 349,
    stock: 70,
    sold: 41,
    images: [],
  },
  {
    name: "Tulsi Veda Wellness Blend",
    category: "Wellness Blends",
    price: 329,
    stock: 90,
    sold: 37,
    images: [],
  },
];

async function seedAdmin(): Promise<void> {
  const existing = await prisma.adminUser.findFirst({
    where: { email: { equals: ADMIN_EMAIL, mode: "insensitive" } },
  });

  if (existing) {
    console.log(`Admin already exists: ${existing.email}`);
    return;
  }

  await prisma.adminUser.create({
    data: {
      id: randomUUID(),
      email: ADMIN_EMAIL,
      name: "Dr. Aruna V.",
      passwordHash: await hashPassword(ADMIN_PASSWORD),
      role: "Superadmin",
      phone: "+91 80 4920 1800",
      jobTitle: "Lead Chemist",
      department: "Ayurvedic R&D",
      location: "Bengaluru",
      bio: "Oversees Ayurvedic formulation trials, batch QC and Vedic traceability for the VIBEVEDA apothecary.",
    },
  });
  console.log(`Created admin: ${ADMIN_EMAIL}`);
}

async function seedCategories(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();

  for (const category of categories) {
    const existing = await prisma.category.findFirst({
      where: {
        deletedAt: null,
        name: { equals: category.name, mode: "insensitive" },
      },
    });

    if (existing) {
      ids.set(category.name.toLowerCase(), existing.id);
      continue;
    }

    const created = await prisma.category.create({
      data: {
        id: randomUUID(),
        name: category.name,
        description: category.description,
        color: category.color,
        status: "active",
      },
    });
    ids.set(category.name.toLowerCase(), created.id);
  }

  console.log(`Categories ready: ${ids.size}`);
  return ids;
}

async function seedProducts(categoryIds: Map<string, string>): Promise<void> {
  let createdCount = 0;

  for (const product of products) {
    const existing = await prisma.product.findFirst({
      where: {
        deletedAt: null,
        name: { equals: product.name, mode: "insensitive" },
      },
    });
    if (existing) continue;

    const categoryId = categoryIds.get(product.category.toLowerCase());
    if (!categoryId) {
      console.warn(`Skipping "${product.name}" — category missing`);
      continue;
    }

    await prisma.product.create({
      data: {
        id: randomUUID(),
        categoryId,
        name: product.name,
        price: product.price,
        stock: product.stock,
        sold: product.sold,
        status: "active",
        images: {
          create: product.images.map((image, index) => ({
            id: randomUUID(),
            url: image.url,
            position: index + 1,
            isPrimary: index === 0,
            altText: image.altText,
          })),
        },
      },
    });
    createdCount += 1;
  }

  console.log(`Products created: ${createdCount}`);
}

async function main(): Promise<void> {
  await seedAdmin();
  const categoryIds = await seedCategories();
  await seedProducts(categoryIds);

  const [adminCount, categoryCount, productCount] = await Promise.all([
    prisma.adminUser.count({ where: { deletedAt: null } }),
    prisma.category.count({ where: { deletedAt: null } }),
    prisma.product.count({ where: { deletedAt: null } }),
  ]);

  console.log(
    `Seed complete — admins: ${adminCount}, categories: ${categoryCount}, products: ${productCount}`,
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
