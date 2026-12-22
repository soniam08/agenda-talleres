export interface Session {
  id: string;
  day: string;
  title: string;
  category: 'Oficios' | 'Ilustración' | 'Fotografía';
  time: string;
  duration: string;
  location: string;
  capacity: number;
  booked: number;
  description: string;
}

export interface Booking {
  name: string;
  fingerprint: string;
}

export type Bookings = Partial<Record<string, Booking[]>>;

export const days = [
  { id: '07', label: 'Mié', long: 'Miércoles 7 de abril' },
  { id: '08', label: 'Jue', long: 'Jueves 8 de abril' },
  { id: '09', label: 'Vie', long: 'Viernes 9 de abril' },
  { id: '10', label: 'Sáb', long: 'Sábado 10 de abril' },
  { id: '11', label: 'Dom', long: 'Domingo 11 de abril' },
];
export const sessions: Session[] = [
  { id:'ceramica', day:'07', title:'Cerámica a mano', category:'Oficios', time:'10:00', duration:'90 min', location:'La Laguna', capacity:12, booked:9, description:'Modelado y texturas para crear un pequeño cuenco. Todos los materiales están incluidos en esta sesión de ejemplo.' },
  { id:'zine', day:'07', title:'Crea tu primer fanzine', category:'Ilustración', time:'17:00', duration:'60 min', location:'Santa Cruz', capacity:10, booked:5, description:'Una hoja, unos pliegues y ocho páginas para contar una historia breve.' },
  { id:'fotos', day:'08', title:'Mirar el barrio', category:'Fotografía', time:'16:30', duration:'75 min', location:'La Laguna', capacity:8, booked:8, description:'Un paseo de observación para practicar encuadre, luz y ritmo visual.' },
  { id:'botanica', day:'09', title:'Dibujo botánico', category:'Ilustración', time:'11:00', duration:'90 min', location:'La Laguna', capacity:12, booked:7, description:'Ejercicios de línea y composición a partir de hojas y ramas.' },
  { id:'libros', day:'09', title:'Encuadernación japonesa', category:'Oficios', time:'17:30', duration:'90 min', location:'Santa Cruz', capacity:8, booked:6, description:'Crea un cuaderno cosido con una técnica de puntadas vistas.' },
  { id:'tintas', day:'10', title:'Estampación en papel', category:'Oficios', time:'10:30', duration:'75 min', location:'Santa Cruz', capacity:14, booked:11, description:'Diseña un motivo y prueba distintas formas de estamparlo sobre papel.' },
  { id:'luz', day:'11', title:'Retratos con luz natural', category:'Fotografía', time:'12:00', duration:'90 min', location:'La Laguna', capacity:10, booked:8, description:'Juega con una ventana, un reflector sencillo y distintos encuadres.' },
  { id:'acuarela-viaje', day:'07', title:'Acuarela de viaje', category:'Ilustración', time:'11:45', duration:'75 min', location:'La Laguna', capacity:12, booked:8, description:'Pinta una postal del paisaje con una paleta de solo tres colores.' },
  { id:'objetos-luz', day:'07', title:'Fotografía de objetos', category:'Fotografía', time:'13:15', duration:'60 min', location:'Santa Cruz', capacity:8, booked:6, description:'Prueba cómo cambian las sombras sobre un mismo objeto con cartulina y luz de ventana.' },
  { id:'sellos-goma', day:'07', title:'Talla tu propio sello', category:'Oficios', time:'15:30', duration:'75 min', location:'La Laguna', capacity:10, booked:9, description:'Diseña una figura sencilla y conviértela en un sello para marcar papel de carta.' },
  { id:'foto-nocturna', day:'07', title:'Fotos al caer la tarde', category:'Fotografía', time:'19:30', duration:'60 min', location:'Santa Cruz', capacity:10, booked:10, description:'Practica el enfoque y la exposición cuando se encienden las primeras luces de la ciudad.' },
  { id:'papel-prensado', day:'08', title:'Papel artesanal con flores', category:'Oficios', time:'10:30', duration:'90 min', location:'La Laguna', capacity:12, booked:7, description:'Haz una hoja de papel reciclado y añade flores prensadas antes de secarla.' },
  { id:'cuaderno-color', day:'08', title:'Cuaderno de color', category:'Ilustración', time:'18:00', duration:'60 min', location:'Santa Cruz', capacity:10, booked:7, description:'Crea tres paletas a partir de recortes y prueba cómo cambian según el fondo.' },
  { id:'retrato-movil', day:'09', title:'Retratos con el móvil', category:'Fotografía', time:'13:00', duration:'60 min', location:'Santa Cruz', capacity:10, booked:5, description:'Juega con la distancia, el encuadre y los fondos para fotografiar un retrato sin accesorios.' },
  { id:'tipografia-mano', day:'10', title:'Letras para carteles', category:'Ilustración', time:'12:45', duration:'75 min', location:'Santa Cruz', capacity:12, booked:8, description:'Dibuja un título a mano y ajusta el espacio entre letras para que se lea desde lejos.' },
  { id:'foto-detalles', day:'10', title:'Pequeños detalles en foto', category:'Fotografía', time:'17:00', duration:'75 min', location:'La Laguna', capacity:8, booked:7, description:'Busca texturas y formas pequeñas y monta una secuencia de tres fotografías.' },
  { id:'bordado', day:'11', title:'Bordado de hojas y ramas', category:'Oficios', time:'10:15', duration:'90 min', location:'La Laguna', capacity:10, booked:7, description:'Borda una rama en tela con dos puntadas básicas y llévate el motivo terminado.' },
  { id:'comic-tres', day:'11', title:'Un cómic en tres viñetas', category:'Ilustración', time:'16:00', duration:'75 min', location:'Santa Cruz', capacity:12, booked:9, description:'Cuenta una escena corta probando qué se puede dejar fuera sin perder la historia.' },
];
export const storageKey = 'agenda-talleres.reservas.v2';
const fingerprintPattern = /^[a-f0-9]{64}$/;
export function readBookings(text: string | null): Bookings {
  if (text == null) return {};
  const raw: unknown = JSON.parse(text);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Formato de reservas inválido.');
  const result: Bookings = {};
  for (const session of sessions) {
    if (!Object.hasOwn(raw, session.id)) continue;
    const entries = (raw as Record<string, unknown>)[session.id];
    if (!Array.isArray(entries) || entries.length > session.capacity - session.booked ||
        !entries.every(isBooking) ||
        new Set(entries.map(entry => entry.fingerprint)).size !== entries.length) {
      throw new Error('Reservas inválidas.');
    }
    result[session.id] = entries.map(({ name, fingerprint }) => ({ name, fingerprint }));
  }
  return result;
}
export function refreshBookingState(read: () => string | null, previous: Bookings): { bookings: Bookings; usable: boolean } {
  try {
    return { bookings: readBookings(read()), usable: true };
  } catch {
    // Conservamos los datos válidos al recibir un estado ilegible.
    return { bookings: previous, usable: false };
  }
}

function isBooking(entry: unknown): entry is Booking {
  return typeof entry === 'object' && entry !== null && 'name' in entry && validName(entry.name)
    && 'fingerprint' in entry && typeof entry.fingerprint === 'string' && fingerprintPattern.test(entry.fingerprint);
}
function validName(name: unknown): name is string {
  return typeof name === 'string' && name.trim().length > 0 && name.length <= 60;
}
export function used(session: Session, bookings: Bookings): number {
  return session.booked + (bookings[session.id]?.length ?? 0);
}
export function filterSessions(day: string, category: string): Session[] {
  return sessions
    .filter(session => session.day === day && (category === 'Todas' || category === session.category))
    .sort((a, b) => a.time.localeCompare(b.time));
}
export function addBooking(session: Session, bookings: Bookings, name: string, fingerprint: string): Bookings {
  const entries = bookings[session.id] ?? [];
  if (used(session, bookings) >= session.capacity || !validName(name) ||
      !fingerprintPattern.test(fingerprint) || entries.some(entry => entry.fingerprint === fingerprint)) return bookings;
  return { ...bookings, [session.id]: [...entries, { name: name.trim(), fingerprint }] };
}
export function cancelBooking(session: Session, bookings: Bookings, fingerprint: string): Bookings {
  const entries = bookings[session.id] ?? [];
  const remaining = entries.filter(entry => entry.fingerprint !== fingerprint);
  return remaining.length === entries.length ? bookings : { ...bookings, [session.id]: remaining };
}
export async function codeFingerprint(code: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.trim().toLowerCase()));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}
