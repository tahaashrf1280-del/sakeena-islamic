import React, {useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  RotateCcw,
  Send,
  Share2,
  SquarePen,
  X,
} from 'lucide-react';
import {toArabicDigits} from '../utils/arabic';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const STORAGE_KEY = 'sakinah_ai_assistant_messages';
const FAB_POSITION_STORAGE_KEY = 'sakinah_ai_fab_position';
const FAB_EDGE_MARGIN = 12;
const FAB_DRAG_THRESHOLD_PX = 6;

interface FabSavedPosition {
  side: 'left' | 'right';
  bottom: number;
}

function loadSavedFabPosition(): FabSavedPosition | null {
  try {
    const raw = localStorage.getItem(FAB_POSITION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      (parsed.side === 'left' || parsed.side === 'right') &&
      typeof parsed.bottom === 'number' &&
      Number.isFinite(parsed.bottom)
    ) {
      return {side: parsed.side, bottom: parsed.bottom};
    }
    return null;
  } catch {
    return null;
  }
}

function saveFabPosition(pos: FabSavedPosition): void {
  try {
    localStorage.setItem(FAB_POSITION_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // Ignore storage quota errors
  }
}

function readSafeAreaInsets(): {top: number; bottom: number} {
  try {
    const styles = getComputedStyle(document.documentElement);
    const top = parseFloat(styles.getPropertyValue('--sat')) || 0;
    const bottom = parseFloat(styles.getPropertyValue('--sab')) || 0;
    return {
      top: Number.isFinite(top) ? top : 0,
      bottom: Number.isFinite(bottom) ? bottom : 0,
    };
  } catch {
    return {top: 0, bottom: 0};
  }
}

function clampFabCoordinates(
  x: number,
  y: number,
  width: number,
  height: number,
): {x: number; y: number} {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const safe = readSafeAreaInsets();
  const minX = FAB_EDGE_MARGIN;
  const maxX = Math.max(minX, vw - width - FAB_EDGE_MARGIN);
  const minY = safe.top + FAB_EDGE_MARGIN;
  const maxY = Math.max(minY, vh - height - safe.bottom - FAB_EDGE_MARGIN);
  return {
    x: Math.min(maxX, Math.max(minX, x)),
    y: Math.min(maxY, Math.max(minY, y)),
  };
}

const QUICK_PROMPTS = [
  'ما تفسير آية الكرسي؟',
  'احكي لي موقفاً من سيرة النبي ﷺ',
  'ما هي أذكار الصباح باختصار؟',
  'كيف أبدأ ختمة تدبر؟',
];

const DISCLAIMER_TEXT =
  'المساعد يقدم معلومات عامة مستندة إلى مصادر موثوقة، ولا يغني عن الرجوع إلى أهل العلم ودار الإفتاء في المسائل الفقهية الدقيقة.';

const IslamicStarCrescentIcon: React.FC<{className?: string}> = ({
  className = 'h-6 w-6',
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* 8-point Islamic geometric star outline */}
    <path
      d="M16 2.5L19.6 8.3L26.3 7.7L24.7 14.3L29.5 19L23.5 21.8L22.5 28.5L16.5 25.3L10.5 28.5L9.5 21.8L3.5 19L8.3 14.3L6.7 7.7L13.4 8.3L16 2.5Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      opacity="0.45"
    />
    {/* Refined crescent */}
    <path
      d="M18.6 9.5C14.7 9.5 11.6 12.6 11.6 16.5C11.6 20.4 14.7 23.5 18.6 23.5C19.8 23.5 21 23.2 22 22.6C20.5 24.4 18.3 25.5 15.8 25.5C11.3 25.5 7.7 21.9 7.7 17.4C7.7 12.9 11.3 9.3 15.8 9.3C16.8 9.3 17.7 9.4 18.6 9.5Z"
      fill="currentColor"
    />
    {/* Small glowing 4-point star inside crescent curve */}
    <path
      d="M21 11.2L21.9 13.6L24.3 14.5L21.9 15.4L21 17.8L20.1 15.4L17.7 14.5L20.1 13.6L21 11.2Z"
      fill="currentColor"
    />
  </svg>
);

function formatMessageTime(iso: string): string {
  try {
    const date = new Date(iso);
    const hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const period = hours >= 12 ? 'م' : 'ص';
    const h12 = hours % 12 || 12;
    return `${toArabicDigits(h12)}:${toArabicDigits(minutes)} ${period}`;
  } catch {
    return '';
  }
}

function loadSavedMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m): m is ChatMessage =>
        m &&
        typeof m.id === 'string' &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        typeof m.timestamp === 'string',
    );
  } catch {
    return [];
  }
}

/**
 * Safely renders lightweight Arabic formatting (**bold**, Quranic quotes ﴿...﴾,
 * bulleted/numbered lines, and clean paragraphs) using pure React elements.
 */
function renderInlineSegments(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|﴿[^﴾]+﴾)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong
          key={idx}
          className="font-semibold text-[#0B3B2E] dark:text-[#F3E6C9]"
        >
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('﴿') && token.endsWith('﴾')) {
      return (
        <span
          key={idx}
          className="font-quran text-[1.12em] leading-[1.9] text-[#0B3B2E] dark:text-[#F3E6C9]"
        >
          {token}
        </span>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function FormattedAssistantText({text}: {text: string}) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: {key: string; ordered: boolean; marker?: string; body: string}[] = [];

  const flushList = (suffix: number) => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const Tag = isOrdered ? 'ol' : 'ul';
    blocks.push(
      <Tag
        key={`list-${suffix}`}
        className={`my-1.5 space-y-1.5 pr-1 text-[13.5px] leading-relaxed ${
          isOrdered ? 'list-none' : 'list-none'
        }`}
      >
        {listItems.map((item) => (
          <li key={item.key} className="flex items-start gap-2">
            <span className="mt-1 shrink-0 text-xs font-semibold text-[#9A7835] dark:text-[#D9BB7C]">
              {item.ordered ? item.marker : '•'}
            </span>
            <span className="flex-1">{renderInlineSegments(item.body)}</span>
          </li>
        ))}
      </Tag>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushList(idx);
      blocks.push(
        <p
          key={`h-${idx}`}
          className="pt-1 text-sm font-semibold text-[#0B3B2E] dark:text-[#F3E6C9]"
        >
          {renderInlineSegments(headingMatch[1])}
        </p>,
      );
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      listItems.push({
        key: `b-${idx}`,
        ordered: false,
        body: bulletMatch[1],
      });
      return;
    }

    const orderedMatch = line.match(/^([0-9٠-٩]+[.)\-])\s+(.+)$/);
    if (orderedMatch) {
      listItems.push({
        key: `o-${idx}`,
        ordered: true,
        marker: orderedMatch[1],
        body: orderedMatch[2],
      });
      return;
    }

    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className="text-[13.5px] leading-[1.85]">
        {renderInlineSegments(line)}
      </p>,
    );
  });

  flushList(lines.length);

  return <div className="space-y-2">{blocks}</div>;
}

export const IslamicAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(loadSavedMessages);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedLastPrompt, setFailedLastPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);

  const [savedFabPos, setSavedFabPos] = useState<FabSavedPosition | null>(
    loadSavedFabPosition,
  );
  const [fabCoords, setFabCoords] = useState<{x: number; y: number} | null>(
    null,
  );
  const [isDraggingFab, setIsDraggingFab] = useState(false);

  const fabRef = useRef<HTMLButtonElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startClientX: number;
    startClientY: number;
    startLeft: number;
    startTop: number;
    width: number;
    height: number;
    moved: boolean;
    lastX: number;
    lastY: number;
  }>({
    active: false,
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    startLeft: 0,
    startTop: 0,
    width: 48,
    height: 48,
    moved: false,
    lastX: 16,
    lastY: 0,
  });
  const snapTimerRef = useRef<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync saved FAB position into live clamped viewport coordinates
  useEffect(() => {
    const syncFabPosition = () => {
      if (!savedFabPos) {
        setFabCoords(null);
        return;
      }
      const isSm = window.matchMedia('(min-width: 640px)').matches;
      const size = fabRef.current?.offsetWidth || (isSm ? 56 : 48);
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const targetX =
        savedFabPos.side === 'left'
          ? FAB_EDGE_MARGIN
          : vw - size - FAB_EDGE_MARGIN;
      const targetY = vh - savedFabPos.bottom - size;
      setFabCoords(clampFabCoordinates(targetX, targetY, size, size));
    };

    syncFabPosition();
    window.addEventListener('resize', syncFabPosition);
    window.addEventListener('orientationchange', syncFabPosition);
    return () => {
      window.removeEventListener('resize', syncFabPosition);
      window.removeEventListener('orientationchange', syncFabPosition);
    };
  }, [savedFabPos, isOpen]);

  // Cleanup any pending snap timer
  useEffect(() => {
    return () => {
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
      }
    };
  }, []);

  // Persist messages to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  // Auto-scroll when opened or new messages arrive
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
  }, [isOpen, messages, isLoading, errorMsg]);

  // Escape key closes panel
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  // Lock body scroll on mobile full-screen sheet
  useEffect(() => {
    if (!isOpen) return;
    const isMobile = window.matchMedia('(max-width: 639px)').matches;
    if (!isMobile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const sendMessage = async (textOverride?: string, isRetry = false) => {
    const rawText = (textOverride ?? inputValue).trim();
    if (!rawText || isLoading) return;

    setErrorMsg(null);
    setFailedLastPrompt(null);

    let nextHistory: ChatMessage[];
    if (isRetry) {
      nextHistory = messages;
    } else {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: rawText,
        timestamp: new Date().toISOString(),
      };
      nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setInputValue('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (response.status === 404) {
        throw new Error(
          'خدمة المساعد الذكي تتطلب خادماً خلفياً متصلاً بـ Gemini API، وهي غير متاحة حالياً في وضع الاستضافة الساكنة.',
        );
      }

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error ||
            'تعذر الحصول على إجابة في الوقت الحالي، يرجى المحاولة بعد قليل.',
        );
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.';
      setErrorMsg(message);
      setFailedLastPrompt(rawText);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    if (isLoading) return;
    setMessages([]);
    setErrorMsg(null);
    setFailedLastPrompt(null);
    setInputValue('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === msg.id ? null : cur));
      }, 1800);
    } catch {
      // Clipboard fallback ignored quietly
    }
  };

  const handleShare = async (msg: ChatMessage) => {
    const shareText = `${msg.content}\n\n— رفيق | تطبيق سكينة`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'إجابة من رفيق — المساعد الإسلامي',
          text: shareText,
        });
      } else {
        await navigator.clipboard.writeText(shareText);
      }
      setSharedId(msg.id);
      window.setTimeout(() => {
        setSharedId((cur) => (cur === msg.id ? null : cur));
      }, 1800);
    } catch {
      // User cancelled share dialog or unsupported
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleFabPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
      lastX: rect.left,
      lastY: rect.top,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  };

  const handleFabPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startClientX;
    const dy = e.clientY - state.startClientY;

    if (!state.moved && Math.hypot(dx, dy) < FAB_DRAG_THRESHOLD_PX) {
      return;
    }

    if (!state.moved) {
      state.moved = true;
      setIsDraggingFab(true);
    }

    const next = clampFabCoordinates(
      state.startLeft + dx,
      state.startTop + dy,
      state.width,
      state.height,
    );
    state.lastX = next.x;
    state.lastY = next.y;
    setFabCoords(next);
  };

  const finishFabPointer = (
    e: React.PointerEvent<HTMLButtonElement>,
    allowTap: boolean,
  ) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    state.active = false;
    state.pointerId = null;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    if (!state.moved) {
      setIsDraggingFab(false);
      if (allowTap) {
        setIsOpen(true);
      }
      return;
    }

    setIsDraggingFab(false);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const centerX = state.lastX + state.width / 2;
    const snapSide: 'left' | 'right' = centerX < vw / 2 ? 'left' : 'right';
    const snappedX =
      snapSide === 'left' ? FAB_EDGE_MARGIN : vw - state.width - FAB_EDGE_MARGIN;
    const snapped = clampFabCoordinates(
      snappedX,
      state.lastY,
      state.width,
      state.height,
    );
    const bottomPx = Math.round(vh - (snapped.y + state.height));
    const persisted: FabSavedPosition = {side: snapSide, bottom: bottomPx};

    setFabCoords(snapped);
    setSavedFabPos(persisted);
    saveFabPosition(persisted);
  };

  const handleFabClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Allow keyboard activation (Enter/Space) while ignoring pointer clicks already handled in pointerup
    if (e.detail === 0) {
      setIsOpen(true);
    }
  };

  return (
    <>
      {/* Draggable Floating AI Action Button */}
      {!isOpen && (
        <button
          ref={fabRef}
          type="button"
          onPointerDown={handleFabPointerDown}
          onPointerMove={handleFabPointerMove}
          onPointerUp={(e) => finishFabPointer(e, true)}
          onPointerCancel={(e) => finishFabPointer(e, false)}
          onClick={handleFabClick}
          aria-label="افتح رفيق - المساعد الإسلامي الذكي"
          title="رفيق - اسحب لتحريك الزر أو اضغط لفتح المساعد"
          style={
            fabCoords
              ? {
                  left: `${fabCoords.x}px`,
                  top: `${fabCoords.y}px`,
                  right: 'auto',
                  bottom: 'auto',
                  transition: isDraggingFab
                    ? 'none'
                    : 'left 280ms cubic-bezier(0.22, 1, 0.36, 1), top 280ms cubic-bezier(0.22, 1, 0.36, 1), transform 180ms ease',
                }
              : undefined
          }
          className={`assistant-fab-glow fixed z-40 flex h-12 w-12 touch-none select-none items-center justify-center rounded-full border border-[#D9BB7C]/60 bg-gradient-to-br from-[#0F513E] via-[#0B3B2E] to-[#07261E] text-[#F3E6C9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB7C] focus-visible:ring-offset-2 sm:h-14 sm:w-14 dark:border-[#D9BB7C]/55 dark:focus-visible:ring-offset-[#071310] ${
            fabCoords
              ? ''
              : 'bottom-[calc(88px+env(safe-area-inset-bottom,0px))] left-4 sm:bottom-24 sm:left-6'
          } ${isDraggingFab ? 'cursor-grabbing scale-105' : 'cursor-grab hover:scale-105 active:scale-95'}`}
        >
          <IslamicStarCrescentIcon className="pointer-events-none h-6 w-6 sm:h-7 sm:w-7" />
          <span className="pointer-events-none absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-[#0B3B2E] bg-gradient-to-br from-[#E7CE93] to-[#C5A059] px-1 text-[8px] font-bold tracking-wide text-[#0B3B2E] shadow-xs sm:h-5 sm:min-w-[20px] sm:text-[9px]">
            AI
          </span>
        </button>
      )}

      {/* Chat Modal / Floating Drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] sm:items-end sm:justify-start sm:bg-transparent sm:p-6 sm:backdrop-blur-none"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rafiq-assistant-title"
          onClick={() => setIsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="assistant-panel-enter flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F4F6F4] shadow-2xl sm:h-[min(650px,calc(100vh-110px))] sm:max-w-[420px] sm:rounded-3xl sm:border sm:border-[#0F513E]/15 dark:bg-[#071310] dark:sm:border-[#C5A059]/25"
          >
            {/* Header */}
            <header className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden bg-gradient-to-l from-[#0B3B2E] via-[#0F513E] to-[#082B21] px-4 pb-3.5 pt-[max(env(safe-area-inset-top,0px),12px)] text-white sm:py-3.5">
              <div
                className="islamic-pattern pointer-events-none absolute inset-0 opacity-45"
                aria-hidden="true"
              />
              <div className="relative z-10 flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#D9BB7C]/45 bg-white/10 text-[#F3E6C9] backdrop-blur-xs">
                  <IslamicStarCrescentIcon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="rafiq-assistant-title"
                    className="truncate text-sm font-semibold text-[#FAF7F0]"
                  >
                    رفيق - المساعد الإسلامي
                  </h2>
                  <p className="flex items-center gap-1.5 text-[11px] text-[#CDE0D8]">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span>متاح للمساعدة</span>
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleNewChat}
                  disabled={isLoading || messages.length === 0}
                  title="محادثة جديدة"
                  aria-label="محادثة جديدة"
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C5A059]/30 bg-white/10 px-2.5 text-xs font-medium text-[#F3E6C9] transition-colors hover:bg-white/20 disabled:opacity-45"
                >
                  <SquarePen className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">محادثة جديدة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="إغلاق المساعد"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#DDE8E3] transition-colors hover:bg-white/15 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </header>

            {/* Fixed Gentle Disclaimer */}
            <div className="shrink-0 border-b border-[#C5A059]/25 bg-[#FBF6EA] px-4 py-2.5 text-[11px] leading-relaxed text-[#6E5422] dark:border-[#C5A059]/20 dark:bg-[#1B170E] dark:text-[#E2C88C]">
              {DISCLAIMER_TEXT}
            </div>

            {/* Messages Area */}
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {messages.length === 0 && !isLoading ? (
                <div className="flex h-full flex-col justify-between gap-6 py-2">
                  <div className="mx-auto max-w-xs space-y-3 pt-4 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl border border-[#C5A059]/35 bg-white text-[#0B3B2E] shadow-xs dark:border-[#C5A059]/30 dark:bg-[#0E211C] dark:text-[#D9BB7C]">
                      <IslamicStarCrescentIcon className="h-8 w-8" />
                    </div>
                    <h3 className="font-quran text-2xl font-bold text-[#0B3B2E] dark:text-[#F3E6C9]">
                      السلام عليكم ورحمة الله
                    </h3>
                    <p className="text-xs leading-relaxed text-[#4E655D] dark:text-[#A4B8AF]">
                      اسألني في تفسير الآيات، أو محطات السيرة النبوية، أو
                      الأذكار اليومية، أو خطط ختمة القرآن والتدبر.
                    </p>
                  </div>

                  {/* Quick Prompts Chips */}
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-medium text-[#6B7F77] dark:text-[#8CA39A]">
                      أسئلة مقترحة للبدء
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendMessage(prompt)}
                          className="min-h-[38px] rounded-2xl border border-[#0F513E]/15 bg-white px-3.5 py-2 text-right text-xs font-medium text-[#0B3B2E] transition-colors hover:border-[#C5A059]/60 hover:bg-[#FBF6EA] dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#E5EEE9] dark:hover:border-[#C5A059]/50 dark:hover:bg-[#132B24]"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((msg) =>
                    msg.role === 'user' ? (
                      <div key={msg.id} className="flex flex-col items-start">
                        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-gradient-to-br from-[#0F513E] to-[#0B3B2E] px-4 py-2.5 text-[13.5px] leading-relaxed text-[#F5F8F6] shadow-xs dark:from-[#16624B] dark:to-[#0E4333]">
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                        <span className="mt-1 px-1 text-[10px] tabular-nums text-[#6B7F77] dark:text-[#7D958C]">
                          {formatMessageTime(msg.timestamp)}
                        </span>
                      </div>
                    ) : (
                      <div key={msg.id} className="flex flex-col items-end">
                        <div className="w-full max-w-[94%] rounded-2xl rounded-tl-sm border border-[#0F513E]/10 bg-white px-4 py-3 text-[#213A32] shadow-xs dark:border-[#C5A059]/18 dark:bg-[#0E211C] dark:text-[#DCE6E1]">
                          <FormattedAssistantText text={msg.content} />

                          {/* Copy & Share Action Row */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#0F513E]/8 pt-2.5 dark:border-[#C5A059]/12">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCopy(msg)}
                                className="flex min-h-[30px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[#476058] transition-colors hover:bg-[#EDF2EE] hover:text-[#0B3B2E] dark:text-[#9BB2A8] dark:hover:bg-[#17332B] dark:hover:text-[#F3E6C9]"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                    <span>تم النسخ</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    <span>نسخ الإجابة</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleShare(msg)}
                                className="flex min-h-[30px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[#476058] transition-colors hover:bg-[#EDF2EE] hover:text-[#0B3B2E] dark:text-[#9BB2A8] dark:hover:bg-[#17332B] dark:hover:text-[#F3E6C9]"
                              >
                                {sharedId === msg.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                    <span>جاهز للمشاركة</span>
                                  </>
                                ) : (
                                  <>
                                    <Share2 className="h-3.5 w-3.5" />
                                    <span>مشاركة</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <span className="text-[10px] tabular-nums text-[#7A8F87] dark:text-[#7D958C]">
                              {formatMessageTime(msg.timestamp)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ),
                  )}

                  {/* Typing Indicator */}
                  {isLoading && (
                    <div className="flex flex-col items-end">
                      <div
                        className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[#0F513E]/10 bg-white px-4 py-3 text-xs text-[#4E655D] shadow-xs dark:border-[#C5A059]/18 dark:bg-[#0E211C] dark:text-[#A4B8AF]"
                        aria-live="polite"
                      >
                        <span>رفيق يكتب الإجابة</span>
                        <span className="flex items-center gap-1" aria-hidden="true">
                          <span className="typing-dot-1 h-1.5 w-1.5 rounded-full bg-[#C5A059]" />
                          <span className="typing-dot-2 h-1.5 w-1.5 rounded-full bg-[#C5A059]" />
                          <span className="typing-dot-3 h-1.5 w-1.5 rounded-full bg-[#C5A059]" />
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Error Card with Retry */}
                  {errorMsg && !isLoading && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-50/90 px-3.5 py-3 text-xs text-amber-900 dark:border-amber-400/25 dark:bg-[#241B0D] dark:text-amber-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <p className="leading-relaxed">{errorMsg}</p>
                        {failedLastPrompt && (
                          <button
                            type="button"
                            onClick={() => sendMessage(failedLastPrompt, true)}
                            className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg bg-amber-900/10 px-2.5 py-1 text-[11px] font-medium hover:bg-amber-900/15 dark:bg-amber-300/15 dark:hover:bg-amber-300/25"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>إعادة المحاولة</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="pb-safe shrink-0 border-t border-[#0F513E]/10 bg-white px-3 py-2.5 dark:border-[#C5A059]/15 dark:bg-[#0B1B17]"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={inputValue}
                  onChange={handleTextareaChange}
                  onKeyDown={handleKeyDown}
                  maxLength={4000}
                  placeholder="اكتب سؤالك هنا..."
                  aria-label="اكتب سؤالك للمساعد الإسلامي"
                  className="max-h-[120px] min-h-[44px] flex-1 resize-none rounded-2xl border border-[#0F513E]/15 bg-[#F4F6F4] px-3.5 py-2.5 text-sm leading-relaxed text-[#11241E] placeholder-[#6B7F77] transition-colors focus:border-[#0F513E]/50 focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#112520] dark:text-[#EAF0EC] dark:placeholder-[#7D958C] dark:focus:border-[#C5A059]/55"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isLoading}
                  aria-label="إرسال السؤال"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0B3B2E] text-[#F3E6C9] transition-all hover:bg-[#0F513E] active:scale-95 disabled:opacity-40 dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
                >
                  <Send className="h-4 w-4 -scale-x-100" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
