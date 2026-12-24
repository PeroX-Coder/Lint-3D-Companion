export interface StreamChatPayload {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  signal?: AbortSignal;
  onDelta: (text: string) => void;
}

/**
 * Streams chat responses from /api/chat over SSE.
 */
export async function streamLintReply({
  messages,
  signal,
  onDelta,
}: StreamChatPayload): Promise<void> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
    signal,
  });

  if (!response.ok) {
    let errorMessage = 'Lint ran into a quick issue replying. Please try again.';
    try {
      const data = await response.json();
      if (typeof data?.error === 'string' && data.error.trim()) {
        errorMessage = data.error;
      }
    } catch {
      // ignore non-JSON body
    }
    throw new Error(errorMessage);
  }

  if (!response.body) {
    throw new Error('Streaming is not supported in this browser.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const rawEvent of events) {
      const line = rawEvent
        .split('\n')
        .find((entry) => entry.startsWith('data:'));
      if (!line) continue;

      const jsonText = line.slice(5).trim();
      if (!jsonText) continue;

      let parsed: { type?: string; text?: string; message?: string };
      try {
        parsed = JSON.parse(jsonText);
      } catch {
        continue;
      }

      if (parsed.type === 'delta' && typeof parsed.text === 'string') {
        onDelta(parsed.text);
      } else if (parsed.type === 'error') {
        throw new Error(parsed.message || 'Lint could not finish that reply.');
      } else if (parsed.type === 'done') {
        return;
      }
    }
  }
}
