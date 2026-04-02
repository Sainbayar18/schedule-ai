'use client';

import { useRef, useState } from 'react';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [employeeName, setEmployeeName] = useState('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async () => {
    if (!file) {
      alert('PDFファイルを選択してください。');
      return;
    }

    if (!employeeName.trim() || !question.trim()) {
      alert('社員名と質問を入力してください。');
      return;
    }

    const userText = `${employeeName} — ${question}`;
    setMessages((prev) => [...prev, { role: 'user', content: userText }]);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('employeeName', employeeName);
      formData.append('question', question);

      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'エラーが発生しました。');
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.answer || '回答が見つかりませんでした。' },
      ]);

      setQuestion('');
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            error instanceof Error ? error.message : 'エラーが発生しました。',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-row justify-center pb-4 md:pb-8 h-dvh bg-background">
      <div className="flex flex-col justify-between items-center gap-4 w-full">
        <div className="flex flex-col gap-4 h-full w-full items-center overflow-y-auto">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full w-full px-4">
              <div className="w-full md:w-[500px] flex flex-col gap-6">
                <div className="pt-24">
                  <h1 className="text-2xl font-semibold tracking-tight">
                    Schedule AI
                  </h1>
                  <p className="text-zinc-500 mt-2">
                    PDFをアップロードして、社員の本日のスケジュールを質問してください。
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <button
                    onClick={() =>
                      setQuestion('今日、何時から何時まで会議がありますか？')
                    }
                    className="text-left rounded-xl border bg-zinc-50 hover:bg-zinc-100 transition p-4"
                  >
                    <div className="font-medium">今日の会議予定</div>
                    <div className="text-sm text-zinc-500 mt-1">
                      会議の時間帯を確認します
                    </div>
                  </button>

                  <button
                    onClick={() =>
                      setQuestion('今日、空いている時間はいつですか？')
                    }
                    className="text-left rounded-xl border bg-zinc-50 hover:bg-zinc-100 transition p-4"
                  >
                    <div className="font-medium">空き時間</div>
                    <div className="text-sm text-zinc-500 mt-1">
                      いつ空いているか確認します
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className="flex flex-row gap-4 px-4 w-full md:w-[500px] md:px-0 first-of-type:pt-20"
            >
              <div className="size-[24px] border rounded-sm p-1 flex flex-col justify-center items-center shrink-0 text-zinc-500">
                {message.role === 'assistant' ? '✦' : '◉'}
              </div>

              <div className="flex flex-col gap-2 w-full">
                <div className="text-zinc-800 flex flex-col gap-4 whitespace-pre-wrap leading-7">
                  {message.content}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex flex-row gap-4 px-4 w-full md:w-[500px] md:px-0">
              <div className="size-[24px] border rounded-sm p-1 flex flex-col justify-center items-center shrink-0 text-zinc-500">
                ✦
              </div>
              <div className="text-zinc-500">回答を生成しています...</div>
            </div>
          )}
        </div>

        <div className="w-full md:max-w-[500px] max-w-[calc(100dvw-32px)] px-4 md:px-0 pb-4">
          {file && (
            <div className="mb-3 rounded-lg border px-3 py-2 text-sm text-zinc-600 bg-zinc-50">
              PDF: {file.name}
            </div>
          )}

          <div className="relative w-full flex flex-col gap-3">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="社員名"
                value={employeeName}
                onChange={(e) => setEmployeeName(e.target.value)}
                className="w-full rounded-lg bg-zinc-100 px-4 py-3 outline-none"
              />

              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block text-sm"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0 rounded-lg bg-zinc-200 hover:bg-zinc-300 px-4 py-3 text-sm font-medium transition"
                >
                 PDF選択
              </button>
            </div>

            <div className="relative">
              <textarea
                placeholder="質問を入力してください..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                rows={3}
                className="min-h-[24px] w-full overflow-hidden resize-none rounded-xl text-base bg-zinc-100 border-none px-4 py-4 pr-14 outline-none"
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    if (!loading) handleSubmit();
                  }
                }}
              />

              <button
                onClick={handleSubmit}
                disabled={loading || !question.trim()}
                className="absolute bottom-2 right-2 rounded-full h-9 w-9 bg-violet-500 text-white disabled:opacity-50"
              >
                ↑
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}