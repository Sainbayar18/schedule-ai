import { prisma } from '../src/lib/prisma';

async function main() {
  const uncategorized = await prisma.department.upsert({
    where: { name: '未分類' },
    update: {},
    create: { name: '未分類' },
  });

  const result = await prisma.employee.updateMany({
    where: {
      departmentId: null,
    },
    data: {
      departmentId: uncategorized.id,
    },
  });

  console.log(`Updated ${result.count} employees.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });