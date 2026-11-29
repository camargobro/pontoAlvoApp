import createError from 'http-errors';
import express from 'express';
import logger from 'morgan';
import conectaDB from './dbConnect.js';
import cors from 'cors';
import helmet from 'helmet';

import pontosRouter from './routes/pontosRouter.js';
import acoesRouter from './routes/acoesRouter.js';
import dashboardRouter from './routes/dashboardRouter.js';
import usuariosRouter from './routes/usuariosRouter.js';
import adminRouter from './routes/adminRouter.js';
import agendamentosRouter from './routes/agendamentosRouter.js';
var app = express();

conectaDB();
const trustProxyHops = process.env.TRUST_PROXY_HOPS ?? '1';
if (!/^[01]$/.test(trustProxyHops)) {
  throw new Error('TRUST_PROXY_HOPS deve ser 0 ou 1.');
}
app.set('trust proxy', Number(trustProxyHops));

const origensConfiguradas = process.env.CORS_ORIGINS;
const origensPermitidas = new Set(
  (origensConfiguradas === undefined
    ? (app.get('env') === 'development' ? ['http://localhost:9000'] : [])
    : origensConfiguradas.split(','))
    .map((origem) => origem.trim())
    .filter(Boolean)
);

app.use(helmet());
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cors({
  origin(origem, callback) {
    callback(null, !origem || origensPermitidas.has(origem));
  }
}));


app.get('/', (req, res) => {
  res.json({ mensagem: 'API funcionando' });
});

app.use('/pontos', pontosRouter);
app.use('/acoes', acoesRouter);
app.use('/dashboard', dashboardRouter);
app.use('/usuario', usuariosRouter);  
app.use('/admin', adminRouter);
app.use('/agendamentos', agendamentosRouter);
// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});


// error handler
app.use(function(err, req, res, next) {
  const status = Number(err.status || err.statusCode);
  const statusCode = Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
  const mensagem = statusCode >= 500 ? 'Erro interno do servidor' : err.message;

  if (statusCode >= 500) {
    console.error('Erro não tratado na API:', err);
  }

  return res.status(statusCode).json({ error: mensagem });
});


export default app;
