import type { ChatEntry } from '../../hooks/useChatSocket';

export default function ChatMessage({ entry }: { entry: ChatEntry }) {
  const time = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(entry.createdAt));

  if (entry.type === 'roll') {
    return (
      <article className="chat-message chat-roll-message">
        <div className="chat-message-heading">
          <strong>{entry.characterName || entry.username}</strong>
          <time>{time}</time>
        </div>
        <p>Rolou {entry.notation}</p>
        <strong className="chat-roll-result">Resultado: {entry.total}</strong>
      </article>
    );
  }

  return (
    <article className="chat-message">
      <div className="chat-message-heading">
        <strong>{entry.characterName || entry.username}</strong>
        <time>{time}</time>
      </div>
      <p>{entry.message}</p>
    </article>
  );
}
