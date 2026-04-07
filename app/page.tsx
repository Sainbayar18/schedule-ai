'use client';

import { useRef, useState, useEffect } from 'react';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

const QUICK_QUESTIONS = [
  { label: '📅 今日の会議', value: '今日の会議予定を教えてください' },
  { label: '🕐 空き時間', value: '今日の空いている時間を教えてください' },
  { label: '📋 週間スケジュール', value: '今週のスケジュールをすべて教えてください' },
];

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [employeeName, setEmployeeName] = useState('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSubmit = async () => {
    if (!file) return alert('PDFファイルを選択してください。');
    if (!employeeName.trim() || !question.trim()) return alert('社員名と質問を入力してください。');

    const userText = `${employeeName} — ${question}`;
    setMessages((prev) => [...prev, { role: 'user', content: userText }]);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('employeeName', employeeName);
      formData.append('question', question);

      const res = await fetch('/api/analyze', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'エラーが発生しました。');

      setMessages((prev) => [...prev, { role: 'assistant', content: data.answer || '回答がありません' }]);
      setQuestion('');
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: error instanceof Error ? error.message : 'Алдаа гарлаа.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped?.type === 'application/pdf') setFile(dropped);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!loading) handleSubmit();
    }
  };

  const autoResize = () => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 160) + 'px';
    }
  };

  return (
    <div style={{
      display: 'flex',
      height: '100dvh',
      background: 'var(--bg-base)',
      fontFamily: 'var(--font-main)',
    }}>
      {/* Sidebar */}
      <aside style={{
        width: '260px',
        minWidth: '260px',
        background: 'var(--bg-surface)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 16px',
        gap: '24px',
      }}>
        {/* Logo */}
        <div style={{ padding: '0 8px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '4px',
          }}>
            <img
              src="/tescom_logo.png"
              alt="HuralAI"
              style={{
                height: '90px',
                width: 'auto',
                maxWidth: '160px',
                objectFit: 'contain',
                display: 'block',
              }}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />

          </div>
        </div>

        {/* PDF Upload */}
        <div style={{ flex: '0 0 auto' }}>
          <div style={{
            fontSize: '11px',
            fontWeight: 500,
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: '10px',
            padding: '0 8px',
          }}>PDFファイル</div>

          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: `1px dashed ${dragOver ? 'var(--accent)' : 'var(--border-hover)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '20px 12px',
              textAlign: 'center',
              cursor: 'pointer',
              background: dragOver ? 'var(--accent-soft)' : 'var(--bg-card)',
              transition: 'all 0.2s ease',
            }}
          >
            {file ? (
              <>
                <div style={{ fontSize: '24px', marginBottom: '6px' }}>📄</div>
                <div style={{ fontSize: '12px', color: 'var(--accent)', fontWeight: 500, wordBreak: 'break-all' }}>
                  {file.name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  クリックして変更
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: '24px', marginBottom: '6px' }}>☁️</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  PDFをドラッグ＆ドロップ
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  またはクリックして選択
                </div>
              </>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
        </div>

        {/* Employee Name */}
        <div style={{ flex: '0 0 auto' }}>
          <div style={{
            fontSize: '11px',
            fontWeight: 500,
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: '10px',
            padding: '0 8px',
          }}>社員名</div>
          <input
            type="text"
            value={employeeName}
            onChange={(e) => setEmployeeName(e.target.value)}
            placeholder="名前を入力..."
            style={{
              width: '100%',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px',
              color: 'var(--text-primary)',
              fontSize: '13px',
              fontFamily: 'var(--font-main)',
              outline: 'none',
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--border-accent)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
          />
          {employeeName && (
            <div style={{
              marginTop: '8px',
              padding: '8px 12px',
              background: 'var(--accent-soft)',
              border: '1px solid var(--border-accent)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <div style={{
                width: '28px', height: '28px',
                background: 'var(--accent)',
                borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '12px', fontWeight: 600, color: '#fff',
                flexShrink: 0,
              }}>
                {employeeName.charAt(0).toUpperCase()}
              </div>
              <span style={{ fontSize: '13px', color: 'var(--accent)', fontWeight: 500 }}>
                {employeeName}
              </span>
            </div>
          )}
        </div>

        {/* Status */}
        <div style={{ marginTop: 'auto', padding: '12px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <div style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: file && employeeName ? '#4ade80' : 'var(--text-muted)',
              boxShadow: file && employeeName ? '0 0 8px rgba(74, 222, 128, 0.5)' : 'none',
            }} />
            <span style={{ fontSize: '12px', color: file && employeeName ? '#4ade80' : 'var(--text-muted)' }}>
              {file && employeeName ? '準備完了' : '設定中'}
            </span>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {!file && '• PDFファイルを選択してください'}{!file && <br />}
            {!employeeName && '• 社員名を入力してください'}
            {file && employeeName && '質問を入力できます ✓'}
          </div>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <header style={{
          padding: '16px 28px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-surface)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
              会議スケジュール
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              ローカルAI（Ollama）でスケジュールを解析
            </div>
          </div>
          {messages.length > 0 && (
            <button
              onClick={() => setMessages([])}
              style={{
                marginLeft: 'auto',
                padding: '6px 14px',
                background: 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                cursor: 'pointer',
                fontFamily: 'var(--font-main)',
              }}
            >
              クリア
            </button>
          )}
        </header>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {messages.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '32px' }}>
              {/* Welcome */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🗓️</div>
                <div style={{ fontSize: '22px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                  こんにちは！
                </div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)', maxWidth: '380px', lineHeight: '1.8' }}>
                  会議スケジュールのPDFをアップロードして、社員名を入力するとスケジュールを確認できます。
                </div>
              </div>

              {/* Quick action cards */}
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q.value}
                    onClick={() => setQuestion(q.value)}
                    style={{
                      padding: '12px 18px',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--text-secondary)',
                      fontSize: '13px',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-main)',
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-accent)';
                      e.currentTarget.style.color = 'var(--text-primary)';
                      e.currentTarget.style.background = 'var(--bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.color = 'var(--text-secondary)';
                      e.currentTarget.style.background = 'var(--bg-card)';
                    }}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={i} style={{
                display: 'flex',
                flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                gap: '12px',
                alignItems: 'flex-start',
              }}>
                {/* Avatar */}
                <div style={{
                  width: '34px', height: '34px', borderRadius: '50%', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '14px', fontWeight: 600,
                  background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg-card)',
                  border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                  color: msg.role === 'user' ? '#fff' : 'var(--text-secondary)',
                }}>
                  {msg.role === 'user' ? (employeeName ? employeeName.charAt(0).toUpperCase() : '?') : '🤖'}
                </div>

                {/* Bubble */}
                <div style={{
                  maxWidth: '70%',
                  padding: '12px 16px',
                  borderRadius: msg.role === 'user' ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                  background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg-card)',
                  border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                  color: msg.role === 'user' ? '#fff' : 'var(--text-primary)',
                  fontSize: '14px',
                  lineHeight: '1.7',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}>
                  {msg.content}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <div style={{
                width: '34px', height: '34px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'var(--bg-card)', border: '1px solid var(--border)', fontSize: '14px',
              }}>🤖</div>
              <div style={{
                padding: '14px 18px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: '4px 16px 16px 16px',
                display: 'flex', gap: '5px', alignItems: 'center',
              }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{
                    width: '6px', height: '6px', borderRadius: '50%',
                    background: 'var(--accent)',
                    animation: 'bounce 1.2s ease-in-out infinite',
                    animationDelay: `${i * 0.2}s`,
                  }} />
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div style={{
          padding: '16px 28px 24px',
          borderTop: '1px solid var(--border)',
          background: 'var(--bg-surface)',
        }}>
          {/* Quick buttons */}
          {messages.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q.value}
                  onClick={() => setQuestion(q.value)}
                  style={{
                    padding: '6px 14px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: '99px',
                    color: 'var(--text-secondary)',
                    fontSize: '12px',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-main)',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border-accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                >
                  {q.label}
                </button>
              ))}
            </div>
          )}

          {/* Textarea input row */}
          <div style={{
            display: 'flex',
            gap: '12px',
            alignItems: 'flex-end',
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '8px 8px 8px 16px',
            transition: 'border-color 0.2s',
          }}
            onFocusCapture={(e) => e.currentTarget.style.borderColor = 'var(--border-accent)'}
            onBlurCapture={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <textarea
              ref={textareaRef}
              placeholder="質問を入力してください... (Enterで送信、Shift+Enterで改行)"
              value={question}
              onChange={(e) => { setQuestion(e.target.value); autoResize(); }}
              onKeyDown={handleKeyDown}
              rows={1}
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '14px',
                fontFamily: 'var(--font-main)',
                lineHeight: '1.6',
                resize: 'none',
                minHeight: '24px',
                maxHeight: '160px',
                paddingTop: '4px',
                paddingBottom: '4px',
              }}
            />
            <button
              onClick={handleSubmit}
              disabled={loading || !question.trim()}
              style={{
                width: '38px', height: '38px', borderRadius: '10px', flexShrink: 0,
                background: loading || !question.trim() ? 'var(--bg-hover)' : 'var(--accent)',
                border: 'none',
                color: loading || !question.trim() ? 'var(--text-muted)' : '#fff',
                fontSize: '16px',
                cursor: loading || !question.trim() ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s',
                transform: 'translateY(0)',
              }}
              onMouseEnter={(e) => { if (!loading && question.trim()) e.currentTarget.style.transform = 'scale(1.05)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
            >
              ↑
            </button>
          </div>
        </div>
      </main>

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-6px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
