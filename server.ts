import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type { BotMode, ClockSimulationMode } from './src/types/idc.ts';
import {
  createLead,
  deleteLead,
  deleteStudent,
  exportDbBuffer,
  getDb,
  listDynamicParams,
  listLeads,
  listLogsConsultas,
  listStudents,
  listTickets,
  updateDynamicParam,
  updateLeadStatus,
  updateTicket,
  upsertStudent,
} from './server/db.ts';
import { evaluateServerSchedule, processChatMessage, resetChatSession } from './server/chatbotEngine.ts';
import { classifyUserUtterance, IDC_INTENT_CORPUS } from './server/mlClassifier.ts';

async function startServer() {
  await getDb();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY.trim() !== '' &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    const hasWhatsAppCloudConfig = Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
        process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
    );
    const schedule = evaluateServerSchedule('live');
    res.json({
      ok: true,
      hasGeminiKey,
      hasWhatsAppCloudConfig,
      schedule,
      whatsappNumber: '+51 951 938 932',
    });
  });

  // Chatbot Conversacional
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const sessionId = typeof req.body?.sessionId === 'string' && req.body.sessionId.trim()
        ? req.body.sessionId.trim().slice(0, 80)
        : 'web-session';
      const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const botMode: BotMode =
        req.body?.botMode === 'ml_local' || req.body?.botMode === 'gemini'
          ? req.body.botMode
          : 'hibrido';
      const clockMode: ClockSimulationMode =
        req.body?.clockMode === 'turno1' ||
        req.body?.clockMode === 'turno2' ||
        req.body?.clockMode === 'fuera_horario' ||
        req.body?.clockMode === 'fin_semana'
          ? req.body.clockMode
          : 'live';

      if (!message) {
        return res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
      }

      const payload = await processChatMessage({
        sessionId,
        message,
        botMode,
        clockMode,
      });
      res.json(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno del chatbot';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/chat/reset', (req: Request, res: Response) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : 'web-session';
    resetChatSession(sessionId);
    res.json({ ok: true });
  });

  // Laboratorio ML / NLU Inspector
  app.post('/api/ml/analyze', async (req: Request, res: Response) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const botMode: BotMode =
        req.body?.botMode === 'ml_local' || req.body?.botMode === 'gemini'
          ? req.body.botMode
          : 'hibrido';
      if (!text) {
        return res.status(400).json({ error: 'Ingresa un texto para analizar.' });
      }
      const analysis = await classifyUserUtterance(text, botMode);
      res.json(analysis);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error en análisis ML';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/ml/corpus', (_req: Request, res: Response) => {
    res.json({
      intents: IDC_INTENT_CORPUS.map((c) => ({
        intent: c.intent,
        label: c.label,
        sampleCount: c.samples.length,
        samples: c.samples,
      })),
    });
  });

  // CRUD BD_Estudiantes_Matriculados
  app.get('/api/students', async (_req: Request, res: Response) => {
    res.json(await listStudents());
  });

  app.post('/api/students', async (req: Request, res: Response) => {
    const dni = typeof req.body?.dni === 'string' ? req.body.dni.trim() : '';
    const nombres_apellidos =
      typeof req.body?.nombres_apellidos === 'string' ? req.body.nombres_apellidos.trim() : '';
    const carrera = typeof req.body?.carrera === 'string' ? req.body.carrera.trim() : '';
    const ciclo_actual =
      typeof req.body?.ciclo_actual === 'string' ? req.body.ciclo_actual.trim() : '';
    const estado = typeof req.body?.estado === 'string' ? req.body.estado.trim() : 'Activo';

    if (!/^\d{8}$/.test(dni)) {
      return res.status(400).json({ error: 'El DNI debe tener exactamente 8 dígitos numéricos.' });
    }
    if (nombres_apellidos.length < 3 || !carrera || !ciclo_actual) {
      return res.status(400).json({ error: 'Completa nombres, carrera y ciclo actual.' });
    }

    const saved = await upsertStudent({
      dni,
      nombres_apellidos,
      carrera,
      ciclo_actual,
      estado,
    });
    res.status(201).json(saved);
  });

  app.delete('/api/students/:dni', async (req: Request, res: Response) => {
    const dni = String(req.params.dni || '').trim();
    if (!/^\d{8}$/.test(dni)) {
      return res.status(400).json({ error: 'DNI inválido.' });
    }
    await deleteStudent(dni);
    res.json({ ok: true });
  });

  // CRUD BD_Leads_Postulantes
  app.get('/api/leads', async (_req: Request, res: Response) => {
    res.json(await listLeads());
  });

  app.post('/api/leads', async (req: Request, res: Response) => {
    const dni = typeof req.body?.dni === 'string' ? req.body.dni.trim() : '';
    const nombres = typeof req.body?.nombres === 'string' ? req.body.nombres.trim() : '';
    const telefono = typeof req.body?.telefono === 'string' ? req.body.telefono.trim() : '';
    const carrera_interes =
      typeof req.body?.carrera_interes === 'string' ? req.body.carrera_interes.trim() : '';
    const estado_atencion =
      typeof req.body?.estado_atencion === 'string' ? req.body.estado_atencion.trim() : 'Nuevo';

    if (!/^\d{8}$/.test(dni)) {
      return res.status(400).json({ error: 'El DNI debe tener 8 dígitos.' });
    }
    if (nombres.length < 3 || telefono.replace(/\D/g, '').length < 9 || !carrera_interes) {
      return res.status(400).json({ error: 'Completa nombre, teléfono válido y carrera.' });
    }
    const lead = await createLead({
      dni,
      nombres,
      telefono,
      carrera_interes,
      estado_atencion,
    });
    res.status(201).json(lead);
  });

  app.patch('/api/leads/:id', async (req: Request, res: Response) => {
    const idLead = Number(req.params.id);
    const estado = typeof req.body?.estado_atencion === 'string' ? req.body.estado_atencion.trim() : '';
    if (!Number.isInteger(idLead) || !estado) {
      return res.status(400).json({ error: 'Datos inválidos para actualizar lead.' });
    }
    await updateLeadStatus(idLead, estado);
    res.json({ ok: true });
  });

  app.delete('/api/leads/:id', async (req: Request, res: Response) => {
    const idLead = Number(req.params.id);
    if (!Number.isInteger(idLead)) {
      return res.status(400).json({ error: 'ID inválido.' });
    }
    await deleteLead(idLead);
    res.json({ ok: true });
  });

  // CRUD BD_Parametros_Dinamicos
  app.get('/api/params', async (_req: Request, res: Response) => {
    res.json(await listDynamicParams());
  });

  app.patch('/api/params/:clave', async (req: Request, res: Response) => {
    const clave = String(req.params.clave || '').trim();
    const valor = typeof req.body?.valor === 'string' ? req.body.valor.trim() : '';
    if (!clave || !valor) {
      return res.status(400).json({ error: 'El valor del parámetro no puede estar vacío.' });
    }
    const updated = await updateDynamicParam(clave, valor);
    if (!updated) {
      return res.status(404).json({ error: 'Parámetro no encontrado.' });
    }
    res.json(updated);
  });

  // Tickets Pendientes & Logs
  app.get('/api/tickets', async (_req: Request, res: Response) => {
    res.json(await listTickets());
  });

  app.patch('/api/tickets/:id', async (req: Request, res: Response) => {
    const idTicket = Number(req.params.id);
    const estado = typeof req.body?.estado === 'string' ? req.body.estado.trim() : 'Atendido';
    const respuesta_admin =
      typeof req.body?.respuesta_admin === 'string' ? req.body.respuesta_admin.trim() : null;
    if (!Number.isInteger(idTicket)) {
      return res.status(400).json({ error: 'ID de ticket inválido.' });
    }
    await updateTicket(idTicket, estado, respuesta_admin);
    res.json({ ok: true });
  });

  app.get('/api/logs', async (_req: Request, res: Response) => {
    res.json(await listLogsConsultas(150));
  });

  app.get('/api/db/export', async (_req: Request, res: Response) => {
    const buffer = await exportDbBuffer();
    res.setHeader('Content-Type', 'application/x-sqlite3');
    res.setHeader('Content-Disposition', 'attachment; filename="idc_chatbot.sqlite"');
    res.send(buffer);
  });

  // Webhook compatible con Meta WhatsApp Business Cloud API (+51 951 938 932)
  app.get('/api/whatsapp/webhook', (req: Request, res: Response) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'idc_whatsapp_verify_2026';

    if (mode === 'subscribe' && token === expectedToken) {
      return res.status(200).send(String(challenge || ''));
    }
    return res.sendStatus(403);
  });

  app.post('/api/whatsapp/webhook', async (req: Request, res: Response) => {
    try {
      const entry = req.body?.entry?.[0];
      const change = entry?.changes?.[0]?.value;
      const msgObj = change?.messages?.[0];
      if (!msgObj) {
        return res.status(200).json({ received: true, ignored: true });
      }
      const fromPhone = String(msgObj.from || 'whatsapp-user');
      const text = String(msgObj.text?.body || msgObj.interactive?.button_reply?.title || 'hola');

      const replyPayload = await processChatMessage({
        sessionId: `wa-${fromPhone}`,
        message: text,
        botMode: 'hibrido',
        clockMode: 'live',
      });

      const waToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
      const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
      let cloudApiSent = false;

      if (waToken && waPhoneId && fromPhone !== 'whatsapp-user') {
        const bodyText = replyPayload.messages.map((m) => m.text).join('\n\n');
        const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(waPhoneId)}/messages`;

        const quickButtons = replyPayload.quickReplies.slice(0, 3);
        const messageBody =
          quickButtons.length > 0
            ? {
                messaging_product: 'whatsapp',
                to: fromPhone,
                type: 'interactive',
                interactive: {
                  type: 'button',
                  body: { text: bodyText.slice(0, 1024) },
                  action: {
                    buttons: quickButtons.map((btn) => ({
                      type: 'reply',
                      reply: {
                        id: btn.value.slice(0, 256),
                        title: btn.label.slice(0, 20),
                      },
                    })),
                  },
                },
              }
            : {
                messaging_product: 'whatsapp',
                to: fromPhone,
                type: 'text',
                text: { body: bodyText.slice(0, 4096) },
              };

        const waRes = await fetch(graphUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${waToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(messageBody),
        });
        cloudApiSent = waRes.ok;
      }

      res.status(200).json({
        received: true,
        to: fromPhone,
        cloudApiSent,
        reply: replyPayload,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error en webhook WhatsApp';
      res.status(500).json({ error: msg });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`IDC Portal & WhatsApp Chatbot server running on http://localhost:${port}`);
  });
}

startServer();
