const API_BASE = "";

export async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Não foi possível completar a solicitação.");
  }
  return data;
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Erro ao ler o arquivo selecionado."));
    reader.readAsDataURL(file);
  });
}

export async function uploadFile(file, kind, token) {
  const dataBase64 = await fileToBase64(file);
  return apiRequest("/api/uploads", {
    method: "POST",
    token,
    body: {
      kind,
      mimeType: file.type,
      filename: file.name,
      dataBase64,
    },
  });
}
