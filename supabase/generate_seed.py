import json
import os
import re
import sqlite3
import uuid

NAMESPACE = uuid.UUID("6ba7b810-9dad-11d1-80b4-00c04fd430c8")

DB_PATH = r"C:\Users\Augusto\.gemini\antigravity\brain\3217f622-d913-4f1e-a293-a31c3d7d365a\.user_uploaded\media_1796049423252_7104202f.db"
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
OUT_SQL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "002_seed.sql")


def make_uuid(entity: str, legacy_id: int) -> str:
    return str(uuid.uuid5(NAMESPACE, f"{entity}:{legacy_id}"))


def dec(val):
    if isinstance(val, bytes):
        try:
            return val.decode("utf-8")
        except UnicodeDecodeError:
            return val.decode("cp1252", errors="replace")
    return val


def sql_str(val):
    if val is None:
        return "NULL"
    s = str(val).replace("'", "''")
    return f"'{s}'"


def sql_date(val):
    if not val:
        return "NULL"
    s = str(val).strip()
    if re.match(r"^\d{4}-\d{2}-\d{2}$", s):
        return f"'{s}'::date"
    return "NULL"


def sql_bool(val):
    return "true" if val else "false"


def sql_num(val, default="NULL"):
    if val is None or val == "":
        return default
    return str(val)


def sql_jsonb(val):
    s = json.dumps(val or [], ensure_ascii=False).replace("'", "''")
    return f"'{s}'::jsonb"


def load_json(name):
    p = os.path.join(DATA_DIR, name)
    if os.path.exists(p):
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    return []


def fetch_table(cur, table_name):
    cols = [dec(c[1]) for c in cur.execute(f'PRAGMA table_info("{table_name}")').fetchall()]
    rows = cur.execute(f'SELECT * FROM "{table_name}"').fetchall()
    return [dict(zip(cols, [dec(v) for v in r])) for r in rows]


def main():
    conn = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True)
    conn.text_factory = bytes
    cur = conn.cursor()

    db_eventos = fetch_table(cur, "eventos")
    db_leads = fetch_table(cur, "leads")
    db_opps = fetch_table(cur, "oportunidades_eventos")
    db_interacoes = fetch_table(cur, "historico_interacoes")
    db_cruzamentos = fetch_table(cur, "cruzamentos_inteligencia")
    db_premissas = fetch_table(cur, "premissas_comerciais")

    json_eventos = {e["id"]: e for e in load_json("eventos_ativos.json")}
    json_leads = {l["id"]: l for l in load_json("leads.json")}
    json_propostas = {p["id_proposta"]: p for p in load_json("propostas_ativas.json")}
    json_interacoes = {i["id_interacao"]: i for i in load_json("interacoes.json")}

    lines = [
        "-- ============================================================================",
        "-- 002_seed.sql - Migração completa de prospeccao.db + enriquecimento JSON",
        "-- ============================================================================",
        "BEGIN;",
        "",
    ]

    # 1. EVENTOS
    lines.append("-- 1. EVENTOS")
    evento_ids = set()
    for row in db_eventos:
        lid = row["id"]
        evento_ids.add(lid)
        je = json_eventos.get(lid, {})
        loc = je.get("localizacao", {})
        per = je.get("periodo", {})
        prom = je.get("promotora", {})
        est = je.get("estrategia_comercial", {})

        cidade = loc.get("cidade") or row.get("cidade")
        estado = loc.get("estado")
        if not estado and cidade and re.search(r"/([A-Z]{2})$", cidade.strip()):
            m = re.search(r"^(.*)/([A-Z]{2})$", cidade.strip())
            if m:
                cidade = m.group(1).strip()
                estado = m.group(2).strip()

        uid = make_uuid("eventos", lid)
        lines.append(
            f"INSERT INTO public.eventos (id, legacy_id, nome_evento, sigla_ou_edicao, data_inicio, data_fim, "
            f"periodo_formatado, recinto, cidade, estado, endereco, segmento, organizadora, iniciativa, site_oficial, "
            f"prioridade, perfil_alvo_expositores, acao_comercial, observacoes, fonte_url, ativo) VALUES ("
            f"{sql_str(uid)}::uuid, {lid}, {sql_str(je.get('nome_evento') or row.get('evento'))}, "
            f"{sql_str(je.get('sigla_ou_edicao'))}, {sql_date(per.get('data_inicio') or row.get('data_inicio'))}, "
            f"{sql_date(per.get('data_fim') or row.get('data_fim'))}, {sql_str(per.get('periodo_formatado'))}, "
            f"{sql_str(loc.get('recinto'))}, {sql_str(cidade)}, {sql_str(estado)}, {sql_str(loc.get('endereco'))}, "
            f"{sql_str(je.get('segmento') or row.get('segmento'))}, {sql_str(prom.get('organizadora'))}, "
            f"{sql_str(prom.get('iniciativa'))}, {sql_str(prom.get('site_oficial'))}, "
            f"{sql_str(est.get('prioridade') or row.get('prioridade'))}, {sql_str(est.get('perfil_alvo_expositores'))}, "
            f"{sql_str(est.get('acao_comercial') or row.get('acao_comercial'))}, {sql_str(row.get('observacoes'))}, "
            f"{sql_str(row.get('fonte_url'))}, true) "
            f"ON CONFLICT (legacy_id) DO UPDATE SET nome_evento = EXCLUDED.nome_evento, data_inicio = EXCLUDED.data_inicio, data_fim = EXCLUDED.data_fim;"
        )

    # 2. LEADS
    lines.append("\n-- 2. LEADS")
    lead_ids = set()
    for row in db_leads:
        lid = row["id"]
        lead_ids.add(lid)
        jl = json_leads.get(lid, {})
        uid = make_uuid("leads", lid)
        ativo = jl["ativo"] if "ativo" in jl else True

        lines.append(
            f"INSERT INTO public.leads (id, legacy_id, empresa, contato_nome, cargo, telefone, email, canal_preferencial, "
            f"evento_interesse, prioridade, temperatura, status, data_primeiro_contato, data_ultimo_contato, "
            f"contexto_ultimo_contato, proxima_acao, data_proxima_acao, observacoes, fonte_url, decisor_validado, "
            f"arquivo_historico_whatsapp, ativo) VALUES ("
            f"{sql_str(uid)}::uuid, {lid}, {sql_str(jl.get('empresa') or row.get('empresa'))}, "
            f"{sql_str(jl.get('contato_nome') if jl.get('contato_nome') is not None else row.get('contato_nome'))}, "
            f"{sql_str(jl.get('cargo') if jl.get('cargo') is not None else row.get('cargo'))}, "
            f"{sql_str(jl.get('telefone') if jl.get('telefone') is not None else row.get('telefone'))}, "
            f"{sql_str(jl.get('email') if jl.get('email') is not None else row.get('email'))}, "
            f"{sql_str(jl.get('canal_preferencial') or row.get('canal_preferencial'))}, "
            f"{sql_str(jl.get('evento_interesse') or row.get('evento_interesse'))}, "
            f"{sql_str(jl.get('prioridade') or row.get('prioridade'))}, "
            f"{sql_str(jl.get('temperatura') or row.get('temperatura'))}, "
            f"{sql_str(jl.get('status') or row.get('status'))}, "
            f"{sql_date(jl.get('data_primeiro_contato') or row.get('data_primeiro_contato'))}, "
            f"{sql_date(jl.get('data_ultimo_contato') or row.get('data_ultimo_contato'))}, "
            f"{sql_str(jl.get('contexto_ultimo_contato') or row.get('contexto_ultimo_contato'))}, "
            f"{sql_str(jl.get('proxima_acao') or row.get('proxima_acao'))}, "
            f"{sql_date(jl.get('data_proxima_acao') or row.get('data_proxima_acao'))}, "
            f"{sql_str(jl.get('observacoes') or row.get('observacoes'))}, "
            f"{sql_str(jl.get('fonte_url') or row.get('fonte_url'))}, "
            f"{sql_str(jl.get('decisor_validado') or row.get('decisor_validado'))}, "
            f"{sql_str(row.get('arquivo_historico_whatsapp'))}, {sql_bool(ativo)}) "
            f"ON CONFLICT (legacy_id) DO UPDATE SET status = EXCLUDED.status, temperatura = EXCLUDED.temperatura, ativo = EXCLUDED.ativo;"
        )

    # 3. OPORTUNIDADES_EVENTOS
    lines.append("\n-- 3. OPORTUNIDADES_EVENTOS")
    opp_ids = set()
    for row in db_opps:
        lid = row["id"]
        opp_ids.add(lid)
        jp = json_propostas.get(lid, {})
        est = jp.get("estande", {})
        com = jp.get("comercial", {})

        lead_legacy = jp.get("codigo_lead") or row["lead_id"]
        ev_legacy = jp.get("codigo_evento") or row["evento_id"]
        if lead_legacy not in lead_ids or ev_legacy not in evento_ids:
            continue

        uid = make_uuid("oportunidades_eventos", lid)
        lead_uid = make_uuid("leads", lead_legacy)
        ev_uid = make_uuid("eventos", ev_legacy)

        status_val = com.get("estagio_proposta") or row.get("status") or "Oportunidade Mapeada"
        temp_val = com.get("temperatura") or row.get("temperatura") or "Morno"
        valor_val = com.get("valor_proposta") if "valor_proposta" in com else (row.get("valor_proposta") or 0.0)
        prob_val = com.get("probabilidade_fechamento_pct") if "probabilidade_fechamento_pct" in com else 0
        pond_val = com.get("valor_ponderado") if "valor_ponderado" in com else 0.0
        ativo = jp["ativo"] if "ativo" in jp else (False if "desqualificad" in status_val.lower() or "perdid" in status_val.lower() else True)

        lines.append(
            f"INSERT INTO public.oportunidades_eventos (id, legacy_id, lead_id, evento_id, tipo_estande, metragem_m2, "
            f"localizacao_estande, status_projeto, status, temperatura, valor_proposta, probabilidade_fechamento_pct, "
            f"valor_ponderado, data_previsao_fechamento, briefing_resumo, proxima_acao, data_proxima_acao, responsavel, ativo) VALUES ("
            f"{sql_str(uid)}::uuid, {lid}, {sql_str(lead_uid)}::uuid, {sql_str(ev_uid)}::uuid, "
            f"{sql_str(est.get('tipo_estande') or row.get('tipo_estande'))}, "
            f"{sql_num(est.get('metragem_m2') if est.get('metragem_m2') is not None else row.get('metragem_m2'))}, "
            f"{sql_str(est.get('localizacao_estande'))}, {sql_str(est.get('status_projeto'))}, "
            f"{sql_str(status_val)}, {sql_str(temp_val)}, {sql_num(valor_val, '0.00')}, {int(prob_val or 0)}, "
            f"{sql_num(pond_val, '0.00')}, {sql_date(com.get('data_previsao_fechamento'))}, "
            f"{sql_str(row.get('briefing_resumo'))}, {sql_str(row.get('proxima_acao'))}, "
            f"{sql_date(row.get('data_proxima_acao'))}, {sql_str(jp.get('responsavel') or 'Augusto E. da Silva')}, {sql_bool(ativo)}) "
            f"ON CONFLICT (legacy_id) DO UPDATE SET status = EXCLUDED.status, valor_proposta = EXCLUDED.valor_proposta, ativo = EXCLUDED.ativo;"
        )

    # 4. HISTORICO_INTERACOES
    lines.append("\n-- 4. HISTORICO_INTERACOES")
    for row in db_interacoes:
        lid = row["id"]
        ji = json_interacoes.get(lid, {})
        lead_legacy = ji.get("lead_id") or row["lead_id"]
        if lead_legacy not in lead_ids:
            continue

        ev_legacy = ji.get("codigo_evento")
        opp_legacy = ji.get("id_proposta")
        uid = make_uuid("historico_interacoes", lid)
        lead_uid = make_uuid("leads", lead_legacy)
        ev_uid_sql = f"{sql_str(make_uuid('eventos', ev_legacy))}::uuid" if ev_legacy in evento_ids else "NULL"
        opp_uid_sql = f"{sql_str(make_uuid('oportunidades_eventos', opp_legacy))}::uuid" if opp_legacy in opp_ids else "NULL"

        prox = ji.get("proxima_acao_gerada") or {}
        ativo = ji["ativo"] if "ativo" in ji else True
        empresa_val = ji.get("empresa") or json_leads.get(lead_legacy, {}).get("empresa") or "Empresa N/D"

        lines.append(
            f"INSERT INTO public.historico_interacoes (id, legacy_id, lead_id, evento_id, oportunidade_id, empresa, contato, "
            f"data_interacao, canal, direcao, tipo, resumo, detalhes, anexos, proxima_acao, data_proxima_acao, responsavel, ativo) VALUES ("
            f"{sql_str(uid)}::uuid, {lid}, {sql_str(lead_uid)}::uuid, {ev_uid_sql}, {opp_uid_sql}, "
            f"{sql_str(empresa_val)}, {sql_str(ji.get('contato'))}, "
            f"{sql_date(ji.get('data_interacao') or row.get('data_interacao'))}, "
            f"{sql_str(ji.get('canal') or row.get('canal'))}, {sql_str(ji.get('direcao'))}, "
            f"{sql_str(ji.get('tipo_interacao') or row.get('tipo'))}, "
            f"{sql_str(ji.get('resumo') or row.get('resumo') or '')}, "
            f"{sql_str(ji.get('detalhes') if ji.get('detalhes') is not None else row.get('detalhes'))}, "
            f"{sql_jsonb(ji.get('anexos', []))}, "
            f"{sql_str(prox.get('acao') if isinstance(prox, dict) else row.get('proxima_acao'))}, "
            f"{sql_date(prox.get('data_prevista') if isinstance(prox, dict) else row.get('data_proxima_acao'))}, "
            f"{sql_str(ji.get('responsavel') or 'Augusto E. da Silva')}, {sql_bool(ativo)}) "
            f"ON CONFLICT (legacy_id) DO UPDATE SET resumo = EXCLUDED.resumo, ativo = EXCLUDED.ativo;"
        )

    # 5. CRUZAMENTOS_INTELIGENCIA
    lines.append("\n-- 5. CRUZAMENTOS_INTELIGENCIA")
    for row in db_cruzamentos:
        lid = row["id"]
        uid = make_uuid("cruzamentos_inteligencia", lid)
        lead_legacy = row.get("lead_id")
        lead_uid_sql = f"{sql_str(make_uuid('leads', lead_legacy))}::uuid" if lead_legacy in lead_ids else "NULL"
        lines.append(
            f"INSERT INTO public.cruzamentos_inteligencia (id, legacy_id, lead_id, contato_salvo, empresa, evento_cruzado, "
            f"forca, evidencia, proxima_acao, fonte, pessoa_correta, funcao_efetiva, validacao) VALUES ("
            f"{sql_str(uid)}::uuid, {lid}, {lead_uid_sql}, {sql_str(row.get('contato_salvo'))}, {sql_str(row.get('empresa'))}, "
            f"{sql_str(row.get('evento_cruzado'))}, {sql_str(row.get('forca'))}, {sql_str(row.get('evidencia'))}, "
            f"{sql_str(row.get('proxima_acao'))}, {sql_str(row.get('fonte'))}, {sql_str(row.get('pessoa_correta'))}, "
            f"{sql_str(row.get('funcao_efetiva'))}, {sql_str(row.get('validacao'))}) "
            f"ON CONFLICT (legacy_id) DO NOTHING;"
        )

    # 6. PREMISSAS_COMERCIAIS
    lines.append("\n-- 6. PREMISSAS_COMERCIAIS")
    for row in db_premissas:
        lid = row["id"]
        uid = make_uuid("premissas_comerciais", lid)
        lines.append(
            f"INSERT INTO public.premissas_comerciais (id, legacy_id, regra, como_aplicar, exemplo_pergunta, quando_usar, evitar, status) VALUES ("
            f"{sql_str(uid)}::uuid, {lid}, {sql_str(row.get('regra'))}, {sql_str(row.get('como_aplicar'))}, "
            f"{sql_str(row.get('exemplo_pergunta'))}, {sql_str(row.get('quando_usar'))}, {sql_str(row.get('evitar'))}, "
            f"{sql_str(row.get('status') or 'ATIVA')}) "
            f"ON CONFLICT (legacy_id) DO NOTHING;"
        )

    lines.append("\nCOMMIT;")

    with open(OUT_SQL, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")

    print(f"Seed gerado em: {OUT_SQL}")
    print(f"  Eventos: {len(db_eventos)} | Leads: {len(db_leads)} | Oportunidades: {len(db_opps)} | Interacoes: {len(db_interacoes)} | Cruzamentos: {len(db_cruzamentos)} | Premissas: {len(db_premissas)}")


if __name__ == "__main__":
    main()
