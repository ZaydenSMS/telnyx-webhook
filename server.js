const express = require("express");
const app = express();
app.use(express.json());

// Guardamos los últimos mensajes recibidos en memoria (simple, no necesita base de datos)
const mensajes = [];
const MAX_MENSAJES = 20;

// Extrae el primer grupo de 4 a 8 dígitos seguidos (típico de un código OTP)
function extraerCodigo(texto) {
  const match = texto && texto.match(/\b\d{4,8}\b/);
  return match ? match[0] : null;
}

// Endpoint que Telnyx va a llamar cuando llegue un SMS
app.post("/webhook/telnyx", (req, res) => {
  try {
    const payload = req.body?.data?.payload;
    const texto = payload?.text || "";
    const de = payload?.from?.phone_number || "desconocido";

    const codigo = extraerCodigo(texto);

    mensajes.unshift({
      fecha: new Date().toLocaleString("es"),
      de,
      texto,
      codigo,
    });

    if (mensajes.length > MAX_MENSAJES) mensajes.pop();

    console.log("SMS recibido:", { de, texto, codigo });

    // Telnyx solo necesita un 200 OK, no espera nada en el body
    res.status(200).send("OK");
  } catch (err) {
    console.error("Error procesando webhook:", err);
    res.status(200).send("OK"); // Responder 200 igual para que Telnyx no reintente indefinidamente
  }
});

// Página simple para ver los mensajes/códigos recibidos desde el navegador
app.get("/", (req, res) => {
  const filas = mensajes
    .map(
      (m) => `
      <tr>
        <td>${m.fecha}</td>
        <td>${m.de}</td>
        <td>${m.texto}</td>
        <td><b style="font-size:1.3em;color:#2563eb">${m.codigo || "-"}</b></td>
      </tr>`
    )
    .join("");

  res.send(`
    <html>
      <head>
        <meta http-equiv="refresh" content="5">
        <title>Mensajes recibidos</title>
        <style>
          body { font-family: sans-serif; padding: 20px; background:#f7f7f8; }
          table { border-collapse: collapse; width: 100%; background:white; }
          td, th { border: 1px solid #ddd; padding: 10px; text-align: left; }
          th { background: #111827; color: white; }
        </style>
      </head>
      <body>
        <h2>Últimos SMS recibidos (se actualiza cada 5s)</h2>
        <table>
          <tr><th>Fecha</th><th>De</th><th>Mensaje</th><th>Código detectado</th></tr>
          ${filas || "<tr><td colspan='4'>Sin mensajes todavía</td></tr>"}
        </table>
      </body>
    </html>
  `);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor escuchando en puerto ${PORT}`));
