import { Pontos } from '../model/modelPonto.js';
import { MAX_ACAO_METRICA } from './limitesAcoes.js';

export { MAX_ACAO_METRICA };

export function dataAcaoValida(data) {
    if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
        return false;
    }

    const dataConvertida = new Date(`${data}T00:00:00.000Z`);
    return !Number.isNaN(dataConvertida.getTime()) &&
        dataConvertida.toISOString().slice(0, 10) === data;
}

export function camposAcaoValidos({ pontoId, data, leads, vendas, degustacao_tele }) {
    const numeroValido = (valor) => {
        if (typeof valor === 'string' && !/^\d+$/.test(valor)) return false;
        if (typeof valor !== 'number' && typeof valor !== 'string') return false;

        const numero = Number(valor);
        return Number.isInteger(numero) && numero >= 0 && numero <= MAX_ACAO_METRICA;
    };

    return typeof pontoId === 'string' &&
        pontoId.trim().length > 0 &&
        dataAcaoValida(data) &&
        numeroValido(leads) &&
        numeroValido(vendas) &&
        numeroValido(degustacao_tele);
}

export async function verificaIdPonto(pontoId, empresaId) {
    const ponto = await Pontos.findOne({ _id: pontoId, empresaId });
    return ponto !== null;
}