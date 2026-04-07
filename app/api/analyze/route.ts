import { NextResponse } from 'next/server';
import { extractText } from 'unpdf';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const file = formData.get('file');
    const employeeName = formData.get('employeeName');
    const question = formData.get('question');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'PDFファイルが見つかりません。' }, { status: 400 });
    }

    if (
      typeof employeeName !== 'string' ||
      typeof question !== 'string' ||
      !employeeName.trim() ||
      !question.trim()
    ) {
      return NextResponse.json({ error: '社員名と質問は必須です。' }, { status: 400 });
    }

    // PDFからテキスト抽出
    const arrayBuffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(arrayBuffer);
    const result = await extractText(uint8, { mergePages: false });

    // ページごとにテキストを取得し、列情報を保持するよう処理
    const pages: string[] = Array.isArray(result.text)
      ? result.text
      : [String(result.text ?? '')];

    const pdfText = pages.join('\n---ページ区切り---\n');

    if (!pdfText.trim()) {
      return NextResponse.json({ error: 'PDFからテキストを抽出できませんでした。' }, { status: 400 });
    }

    // Asia/Tokyo基準で今日の日付を生成
    const now = new Date();
    const tokyoDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Tokyo' }));
    const yyyy = tokyoDate.getFullYear();
    const mm = tokyoDate.getMonth() + 1;
    const dd = tokyoDate.getDate();
    const todayLabel = `${mm}月${dd}日`;

    const prompt = `あなたは社員スケジュール管理システムです。
以下はPDFのスケジュール表（週間カレンダー）から抽出したテキストです。

重要な注意：このPDFは表形式です。各社員の行に対して、各日付の列にスケジュールが記載されています。
表の列の順番は左から：氏名、${mm}月${dd-1>0?dd-1+'日前の日付':'前の日'}、${todayLabel}、その後の日付... の順です。

検索条件：
- 対象社員名：${employeeName}
- 本日の日付：${yyyy}年${todayLabel}
- 検索対象：「${todayLabel}」の列のみ

PDFテキスト：
${pdfText}

質問：${question}

回答ルール：
1. 対象社員の行を見つけ、「${todayLabel}」の列に該当する予定のみを返すこと
2. 他の日付の予定は絶対に使わないこと
3. 「${todayLabel}」の欄が空または予定なしの場合：「${employeeName}さんの${todayLabel}の予定はありません。」とだけ答えること
4. 空き時間を聞かれた場合：勤務時間09:00〜18:00のうち、予定のない時間帯を答えること。予定が全くない場合は「09:00〜12:00、13:00〜18:00が空いています。」と答えること（12:00〜13:00は昼休み）
5. 対象社員が見つからない場合：「該当の社員は見つかりませんでした。」とだけ答えること
6. 日本語で簡潔に答えること
7. 余計な説明や前置きは不要、結果だけを答えること`;

    // Ollama API呼び出し（ストリームなし）
    const ollamaRes = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gemma3:1b',
        prompt,
        stream: false,
        options: {
          temperature: 0.1,   // 低めにして確実な回答
          num_ctx: 8192,       // コンテキスト長
        },
      }),
    });

    if (!ollamaRes.ok) {
      const errText = await ollamaRes.text();
      console.error('Ollama error:', errText);
      return NextResponse.json(
        { error: 'Ollamaとの通信に失敗しました。Ollamaが起動しているか確認してください。' },
        { status: 500 }
      );
    }

    const ollamaData = await ollamaRes.json();
    const answer = ollamaData.response?.trim() || '回答がありません';

    return NextResponse.json({ answer });
  } catch (error: any) {
    console.error(error);

    if (error?.cause?.code === 'ECONNREFUSED') {
      return NextResponse.json(
        { error: 'Ollamaが起動していません。ターミナルで「ollama serve」を実行してください。' },
        { status: 500 }
      );
    }

    return NextResponse.json({ error: 'サーバーエラーが発生しました。' }, { status: 500 });
  }
}