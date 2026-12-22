export class ApiResponseError extends Error {
  status: number;
  retryable: boolean;
  constructor(message: string, status: number, retryable = false) {
    super(message); this.name = 'ApiResponseError'; this.status = status; this.retryable = retryable;
  }
}
/** Never expose HTML from a gateway, login redirect or network interception to the UI. */
export async function readApiResponse(response: Response) {
  const transient = [408, 425, 429, 502, 503, 504].includes(response.status);
  const type = response.headers.get('content-type') ?? '';
  if (response.redirected || !/^application\/(?:[\w.-]+\+)?json(?:\s*;|$)/i.test(type)) {
    throw new ApiResponseError('The server returned an unexpected response. Please try again.', 502, true);
  }
  let data: unknown;
  try { data = await response.json(); }
  catch { throw new ApiResponseError('The server response was interrupted. Please try again.', response.ok ? 502 : response.status, transient || response.ok); }
  if (!response.ok) {
    const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string' ? data.error : 'Request failed. Please try again.';
    throw new ApiResponseError(message, response.status, transient);
  }
  return data;
}
