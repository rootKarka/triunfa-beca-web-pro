// Traduce el nombre de ícono que guarda el CMS (ej. "graduation-cap") al componente de lucide.
// Mapa explícito: así solo se incluyen en el bundle los íconos que realmente se usan.
import {
  Award, Blocks, BookOpenCheck, Brain, Calculator, Calendar, Clock, Crown, Dumbbell, FileText,
  GraduationCap, HeartHandshake, Library, Lightbulb, Mail, MapPin, MessageCircle, Moon, Music,
  Palette, PencilRuler, Phone, Puzzle, School, ShieldCheck, Sparkles, Star, Sun, Target, Trophy,
  UserCheck, Users, Volleyball,
  type LucideIcon, type LucideProps,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  'book-open-check': BookOpenCheck, 'heart-handshake': HeartHandshake, target: Target, trophy: Trophy,
  'graduation-cap': GraduationCap, school: School, library: Library, blocks: Blocks,
  'pencil-ruler': PencilRuler, calculator: Calculator, brain: Brain, lightbulb: Lightbulb,
  sparkles: Sparkles, 'file-text': FileText, users: Users, 'user-check': UserCheck, award: Award,
  star: Star, puzzle: Puzzle, palette: Palette, music: Music, dumbbell: Dumbbell,
  volleyball: Volleyball, crown: Crown, sun: Sun, moon: Moon, clock: Clock, calendar: Calendar,
  'map-pin': MapPin, phone: Phone, mail: Mail, 'message-circle': MessageCircle,
  'shield-check': ShieldCheck,
};

export function Icon({ name, ...props }: { name?: string | null } & Omit<LucideProps, 'name'>) {
  const Component = (name && ICONS[name]) || Sparkles;
  return <Component aria-hidden="true" {...props} />;
}
