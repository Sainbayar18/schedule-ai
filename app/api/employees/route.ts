import { NextResponse } from 'next/server';
import { prisma } from '@/src/lib/prisma';

export async function GET() {
  try {
    const employees = await prisma.employee.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
      },
    });

    return NextResponse.json({ employees });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: '社員一覧の取得に失敗しました。' },
      { status: 500 }
    );
  }
}