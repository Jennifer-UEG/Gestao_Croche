import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";

export function useStoreInfo() {
  const [storeInfo, setStoreInfo] = useState({
    store: {
      name: "Fio & Encanto Crochê",
      tagline: "Peças artesanais feitas ponto a ponto com carinho",
      email: "contato@fioeencanto.com.br",
      phone: "(11) 99482-3100",
      whatsapp: "(11) 99482-3100",
      instagram: "@fioeencanto.croche",
      hours: "Seg a Sex, 09h às 18h",
      pixKey: "contato@fioeencanto.com.br",
    },
    categories: [
      "Vestido",
      "Boné",
      "Roupas para bebê",
      "Naninha",
      "Amigurumi",
      "Top",
      "Bolsa",
      "Outros",
    ],
    statusLabels: {},
  });

  useEffect(() => {
    apiRequest("/api/store-info")
      .then((data) => setStoreInfo(data))
      .catch(() => {});
  }, []);

  return storeInfo;
}
