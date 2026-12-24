// Diccionario completo de Kanto y Islas Sevii (FRLG) - Corregido
const KANTO_ROUTES = [
    // === KANTO (solo zonas con captura) ===
    { id: 88, name: "Pueblo Paleta" }, { id: 101, name: "Ruta 1" },
    { id: 89, name: "Ciudad Verde" }, { id: 122, name: "Ruta 22" },
    { id: 102, name: "Ruta 2" }, { id: 126, name: "Bosque Verde" },
    { id: 103, name: "Ruta 3" }, { id: 127, name: "Monte Moon" },
    { id: 104, name: "Ruta 4" }, { id: 91, name: "Ciudad Celeste" },
    { id: 124, name: "Ruta 24" }, { id: 125, name: "Ruta 25" },
    { id: 105, name: "Ruta 5" }, { id: 106, name: "Ruta 6" },
    { id: 93, name: "Ciudad Carmín" }, { id: 111, name: "Ruta 11" },
    { id: 131, name: "Cueva Diglett" }, { id: 109, name: "Ruta 9" },
    { id: 110, name: "Ruta 10" }, { id: 138, name: "Túnel Roca" },
    { id: 108, name: "Ruta 8" }, { id: 107, name: "Ruta 7" },
    { id: 94, name: "Ciudad Azulona" }, { id: 140, name: "Torre Pokémon" },
    { id: 112, name: "Ruta 12" }, { id: 113, name: "Ruta 13" },
    { id: 114, name: "Ruta 14" }, { id: 115, name: "Ruta 15" },
    { id: 116, name: "Ruta 16" }, { id: 117, name: "Ruta 17" },
    { id: 118, name: "Ruta 18" }, { id: 95, name: "Ciudad Fucsia" },
    { id: 136, name: "Zona Safari (Captura Única)" }, { id: 119, name: "Ruta 19" },
    { id: 120, name: "Ruta 20" }, { id: 139, name: "Islas Espuma" },
    { id: 96, name: "Isla Canela" }, { id: 135, name: "Mansión Pokémon" },
    { id: 121, name: "Ruta 21" }, { id: 142, name: "Central de Energía" },
    { id: 123, name: "Ruta 23" }, { id: 132, name: "Calle Victoria" },
    { id: 141, name: "Cueva Celeste" },

    // === ISLAS SEVII ===
    { id: 143, name: "Isla Prima" }, { id: 150, name: "Camino Candente" },
    { id: 151, name: "Playa Tesoro" }, { id: 175, name: "Monte Ascuas" },
    { id: 145, name: "Isla Tera" }, { id: 153, name: "Puente Unión" },
    { id: 176, name: "Bosque Baya" }, { id: 146, name: "Isla Quarta" },
    { id: 177, name: "Cueva Glaciada" }, { id: 147, name: "Isla Inta (Quinta)" },
    { id: 161, name: "Prado Isla Inta" }, { id: 162, name: "Pilar Recuerdo" },
    { id: 159, name: "Aquarinto" }, { id: 160, name: "Lugar de Recreo" },
    { id: 181, name: "Cueva Perdida" }, { id: 165, name: "Vía Acuática" },
    { id: 166, name: "Valle Ruinas" }, { id: 182, name: "Bosquejo" },
    { id: 164, name: "Vía Verde" }, { id: 152, name: "Cabo Extremo" },
    { id: 163, name: "Isla Aislada" }, { id: 183, name: "Cueva Cambiante" },
    { id: 168, name: "Entrada al Cañón" }, { id: 169, name: "Cañón Sétano" },
    { id: 170, name: "Ruinas Sete" }, { id: 167, name: "Torre Desafío" },

    // === CÁMARAS TANOBY (Ruinas Sete) ===
    { id: 188, name: "Cámara Anémuna (Monean)" },
    { id: 189, name: "Cámara Tulipdos (Liptoo)" },
    { id: 190, name: "Cámara Trisante (Weepth)" },
    { id: 191, name: "Cámara Quarciso (Dilford)" },
    { id: 192, name: "Cámara Hibinca (Scufib)" },
    { id: 193, name: "Cámara Seiris (Rixy)" },
    { id: 194, name: "Cámara Pasiete (Viapois)" },

    // === REGALOS Y FÓSILES ===
    { id: 200, name: "Inicial (Pueblo Paleta)" },
    { id: 201, name: "Magikarp (Compra Ruta 4)" },
    { id: 202, name: "Eevee (Ciudad Azulona)" },
    { id: 203, name: "Hitmonlee/Hitmonchan (Azafrán)" },
    { id: 204, name: "Lapras (Silph S.A.)" },
    { id: 205, name: "Huevo Togepi (Manual)" },
    { id: 206, name: "Fósil Omanyte/Kabuto (Isla Canela)" },
    { id: 207, name: "Fósil Aerodactyl (Isla Canela)" },

    // === CASINO Y ESTÁTICOS ===
    { id: 208, name: "Casino" },
    { id: 209, name: "Estático Ruta 12" },
    { id: 210, name: "Estático Ruta 16" },
    { id: 211, name: "Estático: Central de Energía" },
    { id: 212, name: "Estático: Islas Espuma" },
    { id: 213, name: "Estático: Monte Ascuas" },
    { id: 214, name: "Estático: Bosque Baya" },
    { id: 215, name: "Estático: Cueva Celeste" },
    { id: 216, name: "Evento: Roca Ombligo 1" },
    { id: 217, name: "Evento: Roca Ombligo 2" },
    { id: 218, name: "Evento: Isla Origen (Deoxys)" },

    // === CAPTURAS EXTRA (Ruleta) ===
    { id: 901, name: "Captura Extra 1" },
    { id: 902, name: "Captura Extra 2" },
    { id: 903, name: "Captura Extra 3" },
    { id: 904, name: "Captura Extra 4" },
    { id: 905, name: "Captura Extra 5" },
    { id: 906, name: "Captura Extra 6" },
    { id: 907, name: "Captura Extra 7" },
    { id: 908, name: "Captura Extra 8" },

    // === LIMBO ===
    { id: 999, name: "Pokémon Extra (Revisar)" }
];

// Mapa de equivalencias: ID base de PKHeX -> IDs especiales en KANTO_ROUTES
const SPECIAL_ROUTE_MAP = {
    112: [209], 116: [210], 142: [211], 139: [212], 175: [213], 176: [214], 141: [215],
    174: [216, 217], // Roca Ombligo (Lugia / Ho-Oh)
    187: [218],      // Isla Nacimiento / Origen (Deoxys)
    88: [200],       // Inicial
    104: [201],      // Magikarp compra
    94: [202, 208],  // Eevee + Casino
    98: [203],       // Dojo (Hitmonlee/chan)
    134: [204],      // Lapras
    96: [206, 207],  // Isla Canela -> Fósiles
    144: [145],      // Puerto Isla Tera -> Isla Tera
    154: [145],      // Variante Puerto Isla Tera -> Isla Tera
    179: [167]       // Torre Entrenamiento (Interior) -> Torre Desafío
};

// Diccionario extra de respaldo (IDs antiguos, ciudades sin captura o nombres de mapa)
const ROUTE_NAMES = {
    88: "Pueblo Paleta", 89: "Ciudad Verde", 90: "Ciudad Plateada", 91: "Ciudad Celeste",
    92: "Pueblo Lavanda", 93: "Ciudad Carmín", 94: "Ciudad Azulona", 95: "Ciudad Fucsia",
    96: "Isla Canela", 97: "Meseta Añil", 98: "Ciudad Azafrán",
    99: "Ruta 4", 100: "Ruta 10", 101: "Ruta 1", 102: "Ruta 2", 103: "Ruta 3",
    104: "Ruta 4", 105: "Ruta 5", 106: "Ruta 6", 107: "Ruta 7", 108: "Ruta 8",
    109: "Ruta 9", 110: "Ruta 10", 111: "Ruta 11", 112: "Ruta 12", 113: "Ruta 13",
    114: "Ruta 14", 115: "Ruta 15", 116: "Ruta 16", 117: "Ruta 17", 118: "Ruta 18",
    119: "Ruta 19", 120: "Ruta 20", 121: "Ruta 21", 122: "Ruta 22", 123: "Ruta 23",
    124: "Ruta 24", 125: "Ruta 25",
    126: "Bosque Verde", 127: "Monte Luna", 128: "S.S. Anne", 129: "Vía Subterránea (5-6)",
    130: "Vía Subterránea (7-8)", 131: "Cueva Diglett", 132: "Calle Victoria", 133: "Escondite Rocket",
    134: "Silph S.A.", 135: "Mansión Pokémon", 136: "Zona Safari", 137: "Liga Pokémon",
    138: "Túnel Roca", 139: "Islas Espuma", 140: "Torre Pokémon", 141: "Cueva Celeste",
    142: "Central Eléctrica", 143: "Isla Prima", 144: "Puerto de Isla Tera", 145: "Isla Tera",
    146: "Isla Quarta", 147: "Isla Quinta", 148: "Isla Sétima", 149: "Isla Sexta",
    150: "Camino Candente", 151: "Playa Tesoro", 152: "Cabo Extremo", 153: "Puente Vínculo",
    154: "Puerto de Isla Tera", 155: "Isla Sevii 6", 156: "Isla Sevii 7", 157: "Isla Sevii 8",
    158: "Isla Sevii 9", 159: "Aquarinto", 160: "Lugar de Recreo", 161: "Prado Isla Inta",
    162: "Pilar Recuerdo", 163: "Isla Aislada", 164: "Vía Verde", 165: "Vía Acuática",
    166: "Valle Ruinas", 167: "Torre Desafío", 168: "Entrada del Cañón",
    169: "Cañón Sétano", 170: "Ruinas Sete", 171: "Isla Sevii 22", 172: "Isla Sevii 23",
    173: "Isla Sevii 24", 174: "Roca Ombligo", 175: "Monte Ascuas", 176: "Bosque Baya",
    177: "Cueva Glaciada", 178: "Almacén Rocket", 179: "Torre Desafío (Interior)",
    180: "Agujero Punteado", 181: "Cueva Perdida", 182: "Bosquejo", 183: "Cueva Cambiante",
    184: "Tanoby Chambers (Entrada)", 185: "Camino de Isla Tera", 186: "Llave Tanoby",
    187: "Isla Nacimiento",
    188: "Cámara Anémuna (Monean)", 189: "Cámara Tulipdos (Liptoo)",
    190: "Cámara Trisante (Weepth)", 191: "Cámara Quarciso (Dilford)",
    192: "Cámara Hibinca (Scufib)", 193: "Cámara Seiris (Rixy)",
    194: "Cámara Pasiete (Viapois)", 195: "Spa Ascuas"
};

function getRouteName(id) {
    const route = KANTO_ROUTES.find(r => r.id === id);
    if (route) return route.name;
    if (ROUTE_NAMES[id]) return ROUTE_NAMES[id];
    return `Ruta Desconocida (${id})`;
}