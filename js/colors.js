/**
 * colors.js - Paleta determinística e acessível para eventos (suporta IDs numéricos e UUIDs)
 */

const EVENT_PALETTE = [
  { bg: "#2563EB", border: "#1D4ED8", text: "#FFFFFF" }, // Blue
  { bg: "#059669", border: "#047857", text: "#FFFFFF" }, // Emerald
  { bg: "#7C3AED", border: "#6D28D9", text: "#FFFFFF" }, // Purple
  { bg: "#D97706", border: "#B45309", text: "#FFFFFF" }, // Amber / Orange
  { bg: "#DC2626", border: "#B91C1C", text: "#FFFFFF" }, // Red
  { bg: "#0891B2", border: "#0E7490", text: "#FFFFFF" }, // Cyan
  { bg: "#DB2777", border: "#BE185D", text: "#FFFFFF" }, // Pink
  { bg: "#4F46E5", border: "#4338CA", text: "#FFFFFF" }, // Indigo
  { bg: "#16A34A", border: "#15803D", text: "#FFFFFF" }, // Green
  { bg: "#EA580C", border: "#C2410C", text: "#FFFFFF" }, // Orange-Red
  { bg: "#9333EA", border: "#7E22CE", text: "#FFFFFF" }, // Violet
  { bg: "#0284C7", border: "#0369A1", text: "#FFFFFF" }, // Light Blue
];

/**
 * Retorna as cores calculadas de forma determinística para um evento com base no ID (número ou UUID).
 * @param {number|string} id
 * @returns {{bg: string, border: string, text: string}}
 */
function getEventColor(id) {
  if (id === null || id === undefined) return EVENT_PALETTE[0];

  const numeric = Number(id);
  if (!Number.isNaN(numeric) && String(id).trim() !== "") {
    return EVENT_PALETTE[Math.abs(numeric) % EVENT_PALETTE.length];
  }

  const str = String(id);
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return EVENT_PALETTE[(hash >>> 0) % EVENT_PALETTE.length];
}

window.getEventColor = getEventColor;
