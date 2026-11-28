import mongoose from 'mongoose';
import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import { Empresa } from '../model/modelEmpresa.js';

async function migrarIndiceCnpjEmpresa() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI não configurada.');

  mongoose.set('autoIndex', false);
  await mongoose.connect(process.env.MONGO_URI);

  const collection = mongoose.connection.collection(Empresa.collection.collectionName);
  const indices = await collection.listIndexes().toArray();
  const indicesCnpj = indices.filter((indice) =>
    Object.keys(indice.key).length === 1 && indice.key.cnpj === 1
  );

  for (const indice of indicesCnpj) {
    if (indice.unique) await collection.dropIndex(indice.name);
  }

  if (!indicesCnpj.some((indice) => !indice.unique)) {
    await collection.createIndex(
      { cnpj: 1 },
      { partialFilterExpression: { cnpj: { $type: 'string', $gt: '' } } }
    );
  }

  console.log('Índice de CNPJ atualizado para permitir valores duplicados.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  migrarIndiceCnpjEmpresa()
    .catch((error) => {
      console.error('Erro ao atualizar índice de CNPJ:', error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}
