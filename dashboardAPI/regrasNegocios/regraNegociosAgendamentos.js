
export async function validarAgendamento(agendamento) {
    if (!agendamento || typeof agendamento !== 'object' || Array.isArray(agendamento)) {
        return false;
    }

    const { calendario, data, hora, pontoId, responsavel, contato } = agendamento;
    const textosValidos = [hora, pontoId, responsavel, contato]
        .every(valor => typeof valor === 'string' && valor.trim().length > 0);

    return textosValidos
        && Number.isInteger(calendario)
        && [1, 2, 3].includes(calendario)
        && typeof data === 'string'
        && /^\d{4}-\d{2}-\d{2}$/.test(data)
        && !Number.isNaN(new Date(`${data}T00:00:00.000Z`).getTime())
        && new Date(`${data}T00:00:00.000Z`).toISOString().slice(0, 10) === data;
}