
import ExcelJS from 'exceljs';
import { getAcoes, getAcao, postAcoes, deleteAcao, putAcao } from '../model/modelAcao.js';
import { getPontos } from '../model/modelPonto.js';
import { verificaIdPonto } from '../regrasNegocios/regrasNegociosAcoes.js';

function camposAcaoValidos({ pontoId, data, leads, vendas, degustacao_tele }) {
    const numeroValido = (valor) =>
        (typeof valor === 'string' || typeof valor === 'number') &&
        valor !== '' && valor !== null && valor !== undefined &&
        !(typeof valor === 'string' && valor.trim().length === 0) &&
        Number.isFinite(Number(valor)) && Number(valor) >= 0;

    return typeof pontoId === 'string' && pontoId.trim().length > 0 &&
        typeof data === 'string' && data.trim().length > 0 &&
        Number.isFinite(Date.parse(data)) &&
        numeroValido(leads) && numeroValido(vendas) && numeroValido(degustacao_tele);
}

export async function buscarAcoes(req, res) {
    try {
        const acoes = await getAcoes(req.empresaId);
        res.status(200).json(acoes);
    } catch(error){
        console.error("Erro ao obter ações:", error);
        res.status(500).json({ error: "Erro ao obter ações" });
    }
}

export async function criarAcoes(req, res) {
    try {
        if (!req.body || typeof req.body !== 'object') {
            return res.status(400).json({ error: "Todos os campos são obrigatórios" });
        }
        const { pontoId, data, leads, vendas, degustacao_tele } = req.body;
        if (!camposAcaoValidos({ pontoId, data, leads, vendas, degustacao_tele })) {
            return res.status(400).json({ error: "Todos os campos são obrigatórios" });
        }

        // Validar se pontoId existe
        const pontoExiste = await verificaIdPonto(pontoId, req.empresaId);
        if (!pontoExiste) {
            return res.status(404).json({ error: "Ponto com esse ID não existe" });
        }

        const novaAcao = await postAcoes({
            pontoId,
            data,
            leads,
            vendas,
            degustacao_tele,
            empresaId: req.empresaId,
            usuarioId: req.usuario.id
        });
        res.status(201).json(novaAcao);
    } catch(error){
        console.error("Erro ao criar ação:", error);
        res.status(500).json({ error: "Erro ao criar ação" });
    }
}

export async function removerAcao(req, res) {
    try {
        const { id } = req.params;
        const acao = await getAcao(id, req.empresaId);
        if (!acao) {
            return res.status(404).json({ error: "Ação com esse ID não encontrada" });
        }
        if (req.usuario.papel === 'colaborador' && String(acao.usuarioId || '') !== req.usuario.id) {
            return res.status(403).json({ error: "Você só pode excluir ações registradas por você" });
        }

        const acaoRemovida = await deleteAcao(id, req.empresaId);
        if (!acaoRemovida) {
            return res.status(404).json({ error: "Ação com esse ID não encontrada" });
        }
        res.status(200).json({ message: "Ação removida com sucesso" });
    } catch (error) {
        console.error("Erro ao remover ação:", error);
        res.status(500).json({ error: "Erro ao remover ação" });
    }
}

export async function atualizarAcao(req, res) {
    try {
        const { id } = req.params;
        const acao = await getAcao(id, req.empresaId);
        if (!acao) {
            return res.status(404).json({ error: "Ação com esse ID não encontrada" });
        }
        if (req.usuario.papel === 'colaborador' && String(acao.usuarioId || '') !== req.usuario.id) {
            return res.status(403).json({ error: "Você só pode editar ações registradas por você" });
        }

        if (!req.body || typeof req.body !== 'object') {
            return res.status(400).json({ error: "Todos os campos são obrigatórios e devem ser válidos" });
        }
        const { pontoId, data, leads, vendas, degustacao_tele } = req.body;
        if (!camposAcaoValidos({ pontoId, data, leads, vendas, degustacao_tele })) {
            return res.status(400).json({ error: "Todos os campos são obrigatórios e devem ser válidos" });
        }
        const pontoExiste = await verificaIdPonto(pontoId, req.empresaId);
        if (!pontoExiste) {
            return res.status(404).json({ error: "Ponto com esse ID não existe" });
        }

        const acaoAtualizada = await putAcao(id, req.empresaId, { pontoId, data, leads, vendas, degustacao_tele });

        if (!acaoAtualizada) {
            return res.status(404).json({ error: "Ação com esse ID não encontrada" });
        }
        res.status(200).json(acaoAtualizada);
    } catch (error) {
        console.error("Erro ao atualizar ação:", error);
        res.status(500).json({ error: "Erro ao atualizar ação" });
    }
}

function normalizarTextoBusca(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('pt-BR')
        .trim();
}

function textoQuery(valor) {
    if (valor === undefined) return '';
    return typeof valor === 'string' ? valor.trim() : null;
}

function dataIsoValida(valor) {
    if (!valor) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;

    const data = new Date(`${valor}T00:00:00.000Z`);
    return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

export async function baixarHistoricoAcoesXlsx(req, res) {
    try {
        const busca = textoQuery(req.query.busca);
        const dataInicial = textoQuery(req.query.dataInicial);
        const dataFinal = textoQuery(req.query.dataFinal);

        if (busca === null || dataInicial === null || dataFinal === null ||
            !dataIsoValida(dataInicial) || !dataIsoValida(dataFinal)) {
            return res.status(400).json({ error: 'Filtros de exportação inválidos' });
        }
        if (dataInicial && dataFinal && dataInicial > dataFinal) {
            return res.status(400).json({ error: 'A data inicial deve ser anterior ou igual à data final' });
        }

        const [acoes, pontos] = await Promise.all([
            getAcoes(req.empresaId),
            getPontos(req.empresaId)
        ]);
        const pontosPorId = new Map(pontos.map((ponto) => [String(ponto._id), ponto]));
        const termoBusca = normalizarTextoBusca(busca);
        const registros = acoes
            .map((acao) => {
                const ponto = pontosPorId.get(String(acao.pontoId));
                if (!ponto) return null;

                const data = new Date(acao.data);
                return {
                    acao,
                    ponto,
                    dataIso: Number.isNaN(data.getTime()) ? '' : data.toISOString()
                };
            })
            .filter((registro) => {
                if (!registro) return false;

                const data = registro.dataIso.slice(0, 10);
                if (dataInicial && (!data || data < dataInicial)) return false;
                if (dataFinal && (!data || data > dataFinal)) return false;

                if (!termoBusca) return true;

                const textoBusca = [
                    registro.ponto.nome,
                    registro.ponto.endereco,
                    registro.ponto.telefone,
                    registro.ponto.bairro,
                    registro.ponto.cidade,
                    registro.ponto.tipo,
                    registro.dataIso,
                    registro.acao.leads,
                    registro.acao.vendas,
                    registro.acao.degustacao_tele
                ].map(normalizarTextoBusca).join(' ');

                return textoBusca.includes(termoBusca);
            })
            .sort((a, b) => new Date(b.acao.data) - new Date(a.acao.data));

        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('Histórico de ações');
        sheet.columns = [
            { header: 'Ponto', key: 'ponto', width: 32 },
            { header: 'Endereço', key: 'endereco', width: 40 },
            { header: 'Telefone', key: 'telefone', width: 20 },
            { header: 'Bairro', key: 'bairro', width: 24 },
            { header: 'Cidade', key: 'cidade', width: 24 },
            { header: 'Tipo', key: 'tipo', width: 24 },
            { header: 'Data', key: 'data', width: 15 },
            { header: 'Leads', key: 'leads', width: 12 },
            { header: 'Consultas', key: 'consultas', width: 14 },
            { header: 'Vidas', key: 'vidas', width: 12 }
        ];

        registros.forEach(({ acao, ponto, dataIso }) => {
            sheet.addRow({
                ponto: ponto.nome || `ID: ${acao.pontoId}`,
                endereco: ponto.endereco || '',
                telefone: ponto.telefone || '',
                bairro: ponto.bairro || '',
                cidade: ponto.cidade || '',
                tipo: ponto.tipo || '',
                data: dataIso
                    ? new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(dataIso))
                    : '',
                leads: acao.leads,
                consultas: acao.degustacao_tele ?? 0,
                vidas: acao.vendas
            });
        });

        sheet.getRow(1).font = { bold: true };
        const buffer = await workbook.xlsx.writeBuffer();

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="historico-acoes.xlsx"');
        return res.send(Buffer.from(buffer));
    } catch (error) {
        console.error('Erro ao gerar XLSX do histórico de ações:', error);
        return res.status(500).json({ error: 'Erro ao gerar XLSX do histórico de ações' });
    }
}