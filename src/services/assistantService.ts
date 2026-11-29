import type { AssistantMessage } from '../types/security';

export interface AssistantHealthStatus {
  reachable: boolean;
  assistantAvailable: boolean;
}

export async function checkAssistantHealth(): Promise<AssistantHealthStatus> {
  try {
    const response = await fetch('/api/health', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      return { reachable: false, assistantAvailable: false };
    }
    const data = (await response.json()) as { ok?: boolean; assistantAvailable?: boolean };
    return {
      reachable: Boolean(data.ok),
      assistantAvailable: Boolean(data.assistantAvailable),
    };
  } catch {
    return { reachable: false, assistantAvailable: false };
  }
}

export async function askSecurityAssistant(
  message: string,
  history: AssistantMessage[]
): Promise<string> {
  const payload = {
    message,
    history: history.slice(-10).map((item) => ({
      role: item.role,
      text: item.text,
    })),
  };

  let response: Response;
  try {
    response = await fetch('/api/assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      'Network error while connecting to the assistant endpoint. All local encryption and keyboard tools remain fully operational.'
    );
  }

  let data: { reply?: string; error?: string } = {};
  try {
    data = (await response.json()) as { reply?: string; error?: string };
  } catch {
    throw new Error('Received an unexpected response from the server.');
  }

  if (!response.ok) {
    throw new Error(
      data.error ||
        `Assistant request failed (HTTP ${response.status}). Local security tools continue to work normally.`
    );
  }

  if (!data.reply || typeof data.reply !== 'string') {
    throw new Error('The assistant returned an empty response. Please try again.');
  }

  return data.reply;
}
