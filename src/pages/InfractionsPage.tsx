// src/pages/InfractionsPage.tsx
import { useEffect, useState } from "react";
import { Copy } from "lucide-react";

interface Infraction {
  uuid: string;
  invoiceId: number;
  bankId: string;
  endtoend: string;
  details: string;
  status: string;
  amount: string;
  dataMed: string;
  createdAt: string;
}

interface Pagination {
  count: number;
  page: number;
  perPage: number;
}

interface PixStatus {
  externalId?: string;
  status?: string;
}

export default function InfractionsPage() {
  const [infractions, setInfractions] = useState<
    (Infraction & { pix?: PixStatus })[]
  >([]);
  const [dateFrom, setDateFrom] = useState("2025-09-03");
  const [dateTo, setDateTo] = useState("2025-09-04");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const token = localStorage.getItem("authToken");

  const fetchInfractions = async () => {
    if (!token) return;
    setLoading(true);

    try {
      const res = await fetch(
        `https://api.dubai-cash.com/v1/customers/infraction/list-infraction?dateFrom=${dateFrom}&dateTo=${dateTo}&limitPerPage=10&page=${page}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!res.ok) throw new Error("Falha ao buscar infrações");

      const data = await res.json();
      const meds: Infraction[] = data.meds || [];

      // Para cada infraction, busca o status do PIX
      const enriched = await Promise.all(
        meds.map(async (inf) => {
          try {
            const pixRes = await fetch(
              `https://api.dubai-cash.com/v1/customers/pix/status?endToEnd=${inf.endtoend}`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );

            if (!pixRes.ok) return { ...inf, pix: { status: "Erro" } };

            const pixData = await pixRes.json();
            return {
              ...inf,
              pix: {
                externalId: pixData?.data?.externalId,
                status: pixData?.data?.status,
              },
            };
          } catch {
            return { ...inf, pix: { status: "Erro" } };
          }
        })
      );

      setInfractions(enriched);
      setPagination(data.pagination);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInfractions();
  }, [dateFrom, dateTo, page]);

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(value);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Erro ao copiar:", err);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Infrações + PIX Status</h1>

      <div className="flex gap-2 mb-4">
        <div>
          <label className="block mb-1 text-sm font-medium">
            Data de início
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="border rounded p-2"
          />
        </div>
        <div>
          <label className="block mb-1 text-sm font-medium">Data de fim</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="border rounded p-2"
          />
        </div>
        <button
          onClick={() => setPage(1)}
          className="bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600"
        >
          Buscar
        </button>
      </div>

      {loading ? (
        <p>Carregando...</p>
      ) : (
        <>
          <table className="w-full border border-gray-300 rounded-lg overflow-hidden text-sm">
            <thead className="bg-gray-200">
              <tr>
                <th className="p-2 border">UUID</th>
                <th className="p-2 border">Invoice ID</th>
                <th className="p-2 border">EndToEnd</th>
                <th className="p-2 border">Status</th>
                <th className="p-2 border">Amount</th>
                <th className="p-2 border">ID transação Bynet</th>
                <th className="p-2 border">Pix Status</th>
                <th className="p-2 border">Details</th>
              </tr>
            </thead>
            <tbody>
              {infractions.map((inf) => (
                <tr key={inf.uuid} className="hover:bg-gray-50">
                  <td className="p-2 border">{inf.uuid}</td>
                  <td className="p-2 border">{inf.invoiceId}</td>
                  <td className="p-2 border">{inf.endtoend}</td>
                  <td className="p-2 border">{inf.status}</td>
                  <td className="p-2 border">{inf.amount}</td>
                  <td className="p-2 border flex items-center gap-2">
                    {inf.pix?.externalId || "—"}
                    {inf.pix?.externalId && (
                      <button
                        onClick={() => handleCopy(inf.pix!.externalId!)}
                        className="p-1 rounded hover:bg-gray-200"
                      >
                        <Copy size={16} />
                      </button>
                    )}
                  </td>
                  <td className="p-2 border">{inf.pix?.status || "—"}</td>
                  <td className="p-2 border">{inf.details}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {pagination && (
            <div className="flex justify-between mt-4">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
                className="bg-gray-300 text-gray-700 py-1 px-4 rounded disabled:opacity-50 hover:bg-gray-400"
              >
                Anterior
              </button>
              <span>
                Página {pagination.page} /{" "}
                {Math.ceil(pagination.count / pagination.perPage)}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={
                  page >= Math.ceil(pagination.count / pagination.perPage)
                }
                className="bg-gray-300 text-gray-700 py-1 px-4 rounded disabled:opacity-50 hover:bg-gray-400"
              >
                Próximo
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
