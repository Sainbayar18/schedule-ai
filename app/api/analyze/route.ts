import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { extractText } from 'unpdf';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const file = formData.get('file');
    const employeeName = formData.get('employeeName');
    const question = formData.get('question');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'PDFファイルが見つかりません。' },
        { status: 400 }
      );
    }

    if (
      typeof employeeName !== 'string' ||
      typeof question !== 'string' ||
      !employeeName.trim() ||
      !question.trim()
    ) {
      return NextResponse.json(
        { error: '社員名と質問は必須です。' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY が設定されていません。' },
        { status: 500 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(arrayBuffer);

    const result = await extractText(uint8);

    const pdfText =
      typeof result.text === 'string'
        ? result.text
        : Array.isArray(result.text)
          ? result.text.join('\n')
          : String(result.text ?? '');

    if (!pdfText.trim()) {
      return NextResponse.json(
        { error: 'PDFからテキストを抽出できませんでした。' },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `
あなたは社員スケジュール確認アシスタントです。

対象社員名: ${employeeName}
質問: ${question}

以下はPDFから抽出したスケジュール本文です。
この内容だけを根拠に回答してください。

[スケジュール本文]
${pdfText}

ルール:
- 必ず日本語で回答すること
- PDFに書かれている情報だけを使うこと
- 書かれていない内容を推測で補わないこと
- 対象の社員が見つからない場合は「該当の社員は見つかりませんでした。」と返すこと
- 今日の予定が見つからない場合は「本日の予定は見つかりませんでした。」と返すこと
- 空いている時間を聞かれた場合は、記載された予定時間の隙間だけから判断すること
- 回答は短く、見やすく整理すること
`;

    const aiResult = await model.generateContent(prompt);
    const answer = aiResult.response.text();

    return NextResponse.json({ answer });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました。' },
      { status: 500 }
    );
  }
}