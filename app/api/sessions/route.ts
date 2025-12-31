import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';

// 업로드 디렉토리 생성 (없으면)
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

async function ensureUploadDir() {
  try {
    await fs.access(UPLOAD_DIR);
  } catch {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  }
}

// POST /api/sessions - 세션 저장
export async function POST(request: NextRequest) {
  try {
    await ensureUploadDir();

    const body = await request.json();
    const {
      objectId,
      objectLabel,
      doodlePngBase64,
      combinedPngBase64,
      metricsJson,
      strokesJson,
      reasoningText,
      transcriptText,
      userImageBase64,
    } = body;

    const sessionId = uuidv4();

    // Base64를 파일로 저장 (선택사항 - 여기서는 base64로만 저장)
    // 파일로 저장하려면 아래 주석 해제
    /*
    const doodlePath = path.join(UPLOAD_DIR, `${sessionId}-doodle.png`);
    const combinedPath = path.join(UPLOAD_DIR, `${sessionId}-combined.png`);
    
    if (doodlePngBase64) {
      const base64Data = doodlePngBase64.replace(/^data:image\/png;base64,/, '');
      await fs.writeFile(doodlePath, base64Data, 'base64');
    }
    
    if (combinedPngBase64) {
      const base64Data = combinedPngBase64.replace(/^data:image\/png;base64,/, '');
      await fs.writeFile(combinedPath, base64Data, 'base64');
    }
    */

    const session = await prisma.session.create({
      data: {
        id: sessionId,
        objectId,
        objectLabel,
        doodlePngBase64: doodlePngBase64 || null,
        combinedPngBase64: combinedPngBase64 || null,
        metricsJson,
        strokesJson,
        reasoningText: reasoningText || null,
        transcriptText: transcriptText || null,
        userImageBase64: userImageBase64 || null,
      },
    });

    return NextResponse.json(session);
  } catch (error) {
    console.error('세션 저장 실패:', error);
    const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
    return NextResponse.json(
      { error: '세션 저장 실패', details: errorMessage },
      { status: 500 }
    );
  }
}

// GET /api/sessions - 세션 리스트
export async function GET() {
  try {
    const sessions = await prisma.session.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100, // 최대 100개
    });

    return NextResponse.json(sessions);
  } catch (error) {
    console.error('세션 리스트 로드 실패:', error);
    return NextResponse.json(
      { error: '세션 리스트 로드 실패' },
      { status: 500 }
    );
  }
}

