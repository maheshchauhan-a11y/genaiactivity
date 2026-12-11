// Small fetch wrapper for the site API.
// It returns JSON data, or throws an Error with a short, plain message.
// It never lets a wrong body (for example an HTML 404 page) break JSON parsing.

async function readResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  const trimmed = text.trim();

  if (trimmed.length > 0) {
    try {
      return JSON.parse(trimmed);
    } catch {
      // The server sent HTML or plain text instead of JSON. Handled below.
    }
  }

  if (!response.ok) {
    if (response.status === 404 || response.status === 405) {
      throw new Error(
        `The site server has no API route (error ${response.status}). The API is not deployed. Ask the site owner to check the Vercel deployment.`
      );
    }
    throw new Error(`The site server answered with error ${response.status} and no details.`);
  }

  throw new Error('The site server sent a web page instead of data. The API is not running on this site.');
}

async function send(method: 'GET' | 'POST', path: string, body?: unknown): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the site server. Check your internet connection.');
  }

  const data = await readResponse(response);

  if (!response.ok) {
    const errorText =
      data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (error ${response.status}).`;
    throw new Error(errorText);
  }

  return data;
}

export function apiGet<T>(path: string): Promise<T> {
  return send('GET', path) as Promise<T>;
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return send('POST', path, body) as Promise<T>;
}
