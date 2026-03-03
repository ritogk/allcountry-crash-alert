export async function sendLineMessage(
  channelAccessToken: string,
  userId: string,
  text: string,
): Promise<void> {
  const response = await fetch('https://api.line.me/v2/bot/message/push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${channelAccessToken}`,
    },
    body: JSON.stringify({
      to: userId,
      messages: [{ type: 'text', text }],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`LINE API error: ${response.status} ${body}`);
  }
}
