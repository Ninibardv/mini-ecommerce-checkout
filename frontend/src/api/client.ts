export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`/api${path}`);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  // The backend is part of this project, so its response type is trusted.
  return (await response.json()) as T;
}
