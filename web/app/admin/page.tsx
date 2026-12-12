"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Barbearia = {
  id: string;
  nome: string;
};

type User = {
  id: string;
  nome: string;
  role: "ADMIN" | "BARBEIRO";
  credencial: { email: string };
  barbeariaVinculos: { barbeariaId: string }[];
};

export default function AdminPage() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const [barbearias, setBarbearias] = useState<Barbearia[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [barbeariaNome, setBarbeariaNome] = useState("");
  const [barbeariaErro, setBarbeariaErro] = useState("");

  const [userNome, setUserNome] = useState("");
  const [userRole, setUserRole] = useState<"ADMIN" | "BARBEIRO">("ADMIN");
  const [userEmail, setUserEmail] = useState("");
  const [userSenha, setUserSenha] = useState("");
  const [userBarbeariaId, setUserBarbeariaId] = useState("");
  const [userErro, setUserErro] = useState("");

  async function carregarBarbearias() {
    const res = await fetch("/api/barbearias");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    if (!res.ok) return;
    setBarbearias(await res.json());
  }

  async function carregarUsers() {
    const res = await fetch("/api/users");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    if (!res.ok) return;
    setUsers(await res.json());
  }

  useEffect(() => {
    carregarBarbearias();
    carregarUsers();
  }, []);

  async function criarBarbearia(e: React.FormEvent) {
    e.preventDefault();
    setBarbeariaErro("");

    const res = await fetch("/api/barbearias", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome: barbeariaNome }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setBarbeariaErro(body?.message ?? "Erro ao criar barbearia.");
      return;
    }

    setBarbeariaNome("");
    await carregarBarbearias();
  }

  async function criarUser(e: React.FormEvent) {
    e.preventDefault();
    setUserErro("");

    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: userNome,
        role: userRole,
        email: userEmail,
        senha: userSenha,
        ...(userRole === "BARBEIRO" ? { barbeariaId: userBarbeariaId } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setUserErro(body?.message ?? "Erro ao criar usuário.");
      return;
    }

    setUserNome("");
    setUserEmail("");
    setUserSenha("");
    setUserBarbeariaId("");
    await carregarUsers();
  }

  return (
    <div className="flex flex-col gap-10 p-8 max-w-3xl mx-auto font-sans">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Painel Admin</h1>
        <button
          onClick={handleLogout}
          className="rounded border px-3 py-1 text-sm"
        >
          Sair
        </button>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-medium">Barbearias</h2>

        <form onSubmit={criarBarbearia} className="flex gap-2">
          <input
            className="border rounded px-3 py-2 flex-1"
            placeholder="Nome da barbearia"
            value={barbeariaNome}
            onChange={(e) => setBarbeariaNome(e.target.value)}
            required
          />
          <button type="submit" className="rounded bg-black text-white px-4 py-2">
            Criar
          </button>
        </form>
        {barbeariaErro && <p className="text-red-600 text-sm">{barbeariaErro}</p>}

        <ul className="flex flex-col gap-1">
          {barbearias.map((b) => (
            <li key={b.id} className="border rounded px-3 py-2">
              {b.nome} <span className="text-zinc-400 text-xs">({b.id})</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-medium">Usuários</h2>

        <form onSubmit={criarUser} className="flex flex-col gap-2">
          <input
            className="border rounded px-3 py-2"
            placeholder="Nome"
            value={userNome}
            onChange={(e) => setUserNome(e.target.value)}
            required
          />
          <select
            className="border rounded px-3 py-2"
            value={userRole}
            onChange={(e) => setUserRole(e.target.value as "ADMIN" | "BARBEIRO")}
          >
            <option value="ADMIN">ADMIN</option>
            <option value="BARBEIRO">BARBEIRO</option>
          </select>
          <input
            className="border rounded px-3 py-2"
            type="email"
            placeholder="Email"
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            required
          />
          <input
            className="border rounded px-3 py-2"
            type="password"
            placeholder="Senha"
            value={userSenha}
            onChange={(e) => setUserSenha(e.target.value)}
            required
          />
          {userRole === "BARBEIRO" && (
            <select
              className="border rounded px-3 py-2"
              value={userBarbeariaId}
              onChange={(e) => setUserBarbeariaId(e.target.value)}
              required
            >
              <option value="">Selecione a barbearia</option>
              {barbearias.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nome}
                </option>
              ))}
            </select>
          )}
          <button type="submit" className="rounded bg-black text-white px-4 py-2">
            Criar
          </button>
        </form>
        {userErro && <p className="text-red-600 text-sm">{userErro}</p>}

        <ul className="flex flex-col gap-1">
          {users.map((u) => (
            <li key={u.id} className="border rounded px-3 py-2">
              {u.nome} — {u.role} — {u.credencial.email}
              {u.barbeariaVinculos.length > 0 && (
                <span className="text-zinc-400 text-xs">
                  {" "}
                  (barbearia: {u.barbeariaVinculos[0].barbeariaId})
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
