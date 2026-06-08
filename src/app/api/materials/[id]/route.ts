import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const material = await prisma.material.findFirst({
    where: { id: parseInt(id), is_deleted: 0 },
    include: { foamMaterial: { include: { density: true } } },
  })
  if (!material) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(material)
}
