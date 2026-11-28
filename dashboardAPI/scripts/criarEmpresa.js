import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import { postEmpresa } from '../model/modelEmpresa.js';
import { postUsuario } from '../model/modelUsuario.js';
import {
  emailValido,
  normalizarCnpj,
  normalizarEmail,
  verificarEmailDuplicado
} from '../regrasNegocios/regraNegociosUsuarios.js';

async function criarEmpresa() {
  const nome = String(process.env.EMPRESA_NOME || '').trim();
  const cnpj = normalizarCnpj(process.env.EMPRESA_CNPJ);
  const uf = String(process.env.EMPRESA_UF || '').trim().toUpperCase();
  const gestorNome = String(process.env.GESTOR_NOME || '').trim();
  const gestorEmail = normalizarEmail(process.env.GESTOR_EMAIL);
  const gestorSenha = process.env.GESTOR_SENHA || '';

  if (!process.env.MONGO_URI) throw new Error('MONGO_URI não configurada.');
  if (!nome || cnpj.length !== 14 || !['PR', 'RS'].includes(uf) || !gestorNome ||
      !emailValido(gestorEmail) || gestorSenha.length < 8) {
    throw new Error(
      'Configure EMPRESA_NOME, EMPRESA_CNPJ (14 caracteres), EMPRESA_UF (PR ou RS), ' +
      'GESTOR_NOME, GESTOR_EMAIL válido e GESTOR_SENHA (mínimo 8 caracteres).'
    );
  }

  await mongoose.connect(process.env.MONGO_URI);

  if (await verificarEmailDuplicado(gestorEmail)) {
    throw new Error('Já existe um usuário com esse e-mail.');
  }

  const senhaHash = await bcrypt.hash(gestorSenha, 10);
  const session = await mongoose.startSession();

  try {
    let empresaId;
    await session.withTransaction(async () => {
      const empresa = await postEmpresa({ nome, cnpj, uf }, { session });
      await postUsuario({
        nome: gestorNome,
        email: gestorEmail,
        senha: senhaHash,
        empresaId: String(empresa._id),
        papel: 'gestor'
      }, { session });
      empresaId = String(empresa._id);
    });

    console.log(`Empresa e gestor criados com sucesso. ID da empresa: ${empresaId}`);
  } finally {
    await session.endSession();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  criarEmpresa()
    .catch((error) => {
      console.error('Erro ao criar empresa e gestor:', error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}