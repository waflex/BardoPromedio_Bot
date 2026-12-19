module.exports = async (error, queue) => {
  console.error("[DisTube]", queue?.id, error.errorCode ?? error.name);
  await queue?.textChannel?.send("No pude reproducir la pista. Prueba con otra fuente.");
};
