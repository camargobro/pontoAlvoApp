const tiposPonto = [
    'Farmácia',
    'Local Público',
    'Supermercado',
    'Clínica',
    'Posto de Gasolina',
    'SIPAT',
    'OUTROS'
];

const cidadesConhecidas = [
    'Porto Alegre',
    'Curitiba',
    'São José dos Pinhais',
    'Colombo',
    'Pinhais',
    'Araucária',
    'Almirante Tamandaré',
    'Campo Largo',
    'Fazenda Rio Grande',
    'Piraquara',
    'Alvorada',
    'Viamão',
    'Canoas',
    'São Leopoldo',
    'Cachoeirinha'
];

const aliasesTiposPonto = new Map([
    ['farmacias', 'Farmácia'],
    ['locais publicos', 'Local Público'],
    ['supermercados', 'Supermercado'],
    ['clinicas', 'Clínica'],
    ['postos de gasolina', 'Posto de Gasolina'],
    ['sipats', 'SIPAT']
]);

const sufixoUfCidade = /\s*-\s*(?:AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO|rio\s+grande\s+do\s+sul)$/i;

function normalizarChave(valor) {
    return String(valor ?? '')
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('pt-BR')
        .replace(/\s+/g, ' ');
}

function semSufixoUf(valor) {
    return String(valor ?? '')
        .split(',')[0]
        .trim()
        .replace(sufixoUfCidade, '')
        .trim();
}

export function chaveCidade(valor) {
    const cidade = semSufixoUf(valor);
    const chave = normalizarChave(cidade);
    return chave === 'poa' || chave === 'p. alegre' ? 'porto alegre' : chave;
}

export function normalizarCidade(valor) {
    const texto = semSufixoUf(valor).replace(/\s+/g, ' ');
    const chave = chaveCidade(texto);
    const cidadeConhecida = cidadesConhecidas.find((cidade) => chaveCidade(cidade) === chave);
    return cidadeConhecida || texto;
}

export function normalizarTipoPonto(valor) {
    const chave = normalizarChave(valor);
    const tipoPlural = aliasesTiposPonto.get(chave);
    if (tipoPlural) return tipoPlural;

    const tipoConhecido = tiposPonto.find((tipo) => normalizarChave(tipo) === chave);
    return tipoConhecido || (chave ? 'OUTROS' : '');
}
