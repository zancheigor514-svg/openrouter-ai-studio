const API_URL = "http://localhost:8000";

export async function getModels() {
  const response = await fetch(`${API_URL}/api/models`);
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.detail || "Nao foi possivel carregar os modelos.");
  }
  return response.json();
}

export async function sendMessage(data) {
  const response = await fetch(`${API_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      typeof result.detail === "string"
        ? result.detail
        : "Erro ao enviar mensagem."
    );
  }

  return result;
}

export async function getDocuments() {
  const response = await fetch(`${API_URL}/api/documents`);
  if (!response.ok) throw new Error("Não foi possível carregar os documentos.");
  return (await response.json()).data;
}

export async function uploadDocument(file) {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(`${API_URL}/api/documents`, { method: "POST", body });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || "Não foi possível enviar o documento.");
  return result;
}

export async function deleteDocument(id) {
  const response = await fetch(`${API_URL}/api/documents/${id}`, { method: "DELETE" });
  const result = await response.json();
  if (!response.ok) throw new Error(result.detail || "Não foi possível excluir o documento.");
  return result;
}

export async function getConversationMessages(id) {
  const response = await fetch(`${API_URL}/api/conversations/${id}/messages`);
  if (!response.ok) throw new Error("Não foi possível carregar a conversa.");
  return (await response.json()).data;
}

export function getGeneratedFileUrl(fileId) {
  return `${API_URL}/api/files/${fileId}`;
}


export async function getHistory() {
  const response = await fetch(`${API_URL}/api/history`);

  if (!response.ok) {
    throw new Error("Não foi possível carregar o histórico.");
  }

  const result = await response.json();

  return result.data;
}


export async function getPrompts() {
  const response = await fetch(`${API_URL}/api/prompts`);

  if (!response.ok) {
    throw new Error("Não foi possível carregar os prompts.");
  }

  const result = await response.json();
  return result.data;
}

export async function createPrompt(data) {
  const response = await fetch(`${API_URL}/api/prompts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.detail || "Erro ao criar prompt.");
  }

  return result;
}

export async function updatePrompt(id, data) {
  const response = await fetch(`${API_URL}/api/prompts/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.detail || "Erro ao atualizar prompt.");
  }

  return result;
}

export async function deletePrompt(id) {
  const response = await fetch(`${API_URL}/api/prompts/${id}`, {
    method: "DELETE",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.detail || "Erro ao excluir prompt.");
  }

  return result;
}

export async function getMetrics() {
  const response = await fetch(`${API_URL}/api/metrics`);

  if (!response.ok) {
    throw new Error("Não foi possível carregar as métricas.");
  }

  return await response.json();
}
