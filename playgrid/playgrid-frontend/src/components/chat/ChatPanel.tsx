import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, getChatHistory } from '../../api';
import type { ChatMessage as ChatMessageData } from '../../api';
import { useChatSocket, toChatEntry } from '../../hooks/useChatSocket';
import type { ChatEntry } from '../../hooks/useChatSocket';
import type { MapSocket } from '../../services/socket';
import ChatMessage from './ChatMessage';
import './ChatPanel.scss';

interface ChatPanelProps {
  campaignId: string;
  token: string;
  socket: MapSocket | null;
}

function mergeEntries(
  current: ChatEntry[],
  additions: ChatEntry[],
): ChatEntry[] {
  const unique = new Map(current.map((entry) => [entry.id, entry]));
  additions.forEach((entry) => unique.set(entry.id, entry));
  return Array.from(unique.values()).sort(
    (first, second) =>
      new Date(first.createdAt).getTime() -
      new Date(second.createdAt).getTime(),
  );
}

function mapHistory(messages: ChatMessageData[]): ChatEntry[] {
  return messages.map(toChatEntry);
}

export default function ChatPanel({
  campaignId,
  token,
  socket,
}: ChatPanelProps) {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [message, setMessage] = useState('');
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [sendError, setSendError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const handleEntry = useCallback((entry: ChatEntry) => {
    setEntries((current) => mergeEntries(current, [entry]));
  }, []);
  const chat = useChatSocket({ campaignId, socket, onEntry: handleEntry });

  useEffect(() => {
    let active = true;
    setHistoryLoading(true);
    setHistoryError('');
    getChatHistory(token, campaignId)
      .then((history) => {
        if (active) {
          setEntries((current) => mergeEntries(current, mapHistory(history)));
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          setHistoryError('Sua sessão expirou. Entre novamente.');
        } else {
          setHistoryError(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar o histórico.',
          );
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [campaignId, token]);

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [entries]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSendError('');
    if (!chat.sendMessage(message)) {
      setSendError('Conectando ao chat; tente novamente em instantes.');
      return;
    }
    setMessage('');
  }

  return (
    <aside aria-label="Chat da campanha" className="chat-panel">
      <header className="chat-panel-header">
        <div>
          <span className="eyebrow">MESA AO VIVO</span>
          <h2>Chat</h2>
        </div>
        <span className={`chat-connection${chat.joined ? ' is-connected' : ''}`}>
          <span />
          {chat.joined ? 'CONECTADO' : 'CONECTANDO'}
        </span>
      </header>

      {chat.error && <p className="chat-panel-error" role="status">{chat.error}</p>}
      {historyError && <p className="chat-panel-error" role="alert">{historyError}</p>}

      <div className="chat-message-list" ref={listRef}>
        {historyLoading && entries.length === 0 ? (
          <p className="chat-empty-state">Carregando histórico...</p>
        ) : entries.length === 0 ? (
          <p className="chat-empty-state">As mensagens da mesa aparecerão aqui.</p>
        ) : (
          entries.map((entry) => <ChatMessage entry={entry} key={entry.id} />)
        )}
      </div>

      <form className="chat-compose" onSubmit={handleSubmit}>
        {sendError && <p className="chat-panel-error" role="alert">{sendError}</p>}
        <textarea
          aria-label="Escreva uma mensagem"
          maxLength={2000}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Escreva para a mesa..."
          rows={2}
          value={message}
        />
        <button
          aria-label="Enviar mensagem"
          disabled={!chat.joined || !message.trim()}
          type="submit"
        >
          Enviar <span aria-hidden="true">↗</span>
        </button>
      </form>
    </aside>
  );
}
