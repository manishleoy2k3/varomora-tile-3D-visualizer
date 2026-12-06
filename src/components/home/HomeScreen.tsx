import { ArrowRight, Bath, BedDouble, CookingPot, PlusSquare, Sofa } from 'lucide-react';
import { useTileStore } from '../../store/useTileStore';
import type { RoomCardItem } from '../../types/room';

const ROOM_CARDS: RoomCardItem[] = [
  {
    id: 'bathroom',
    title: 'Bathroom',
    subtitle: 'Modern sanctuary with vanity, freestanding tub & rain shower',
    available: true,
    layoutUrl: '/layouts/bathroom_01.json',
    badge: '3D Ready',
  },
  {
    id: 'bedroom',
    title: 'Bedroom',
    subtitle: 'Master suite floor & accent wall visualizer',
    available: false,
    badge: 'Coming Soon',
  },
  {
    id: 'kitchen',
    title: 'Kitchen',
    subtitle: 'Backsplash, counter & floor tile combinations',
    available: false,
    badge: 'Coming Soon',
  },
  {
    id: 'living',
    title: 'Living Room',
    subtitle: 'Large-format slabs & open-plan flooring',
    available: false,
    badge: 'Coming Soon',
  },
  {
    id: 'custom-room',
    title: 'Create your own room',
    subtitle: 'Draw custom dimensions & place fixtures',
    available: false,
    badge: 'Phase 3',
  },
];

const ROOM_ICONS: Record<string, typeof Bath> = {
  bathroom: Bath,
  bedroom: BedDouble,
  kitchen: CookingPot,
  living: Sofa,
  'custom-room': PlusSquare,
};

export function HomeScreen() {
  const openRoom = useTileStore((s) => s.openRoom);
  const loadRoomLayout = useTileStore((s) => s.loadRoomLayout);
  const loadCatalogue = useTileStore((s) => s.loadCatalogue);

  const handleOpenRoom = async (card: RoomCardItem) => {
    if (!card.available || !card.layoutUrl) return;
    openRoom(card.id);
    await Promise.all([loadCatalogue(), loadRoomLayout(card.layoutUrl)]);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-6 flex flex-col gap-1 sm:mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl lg:text-4xl">
          Choose a space to visualize
        </h1>
        <p className="text-sm text-ink-muted sm:text-base">
          Select a room template to preview Varomora tiles in real-time 3D.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:gap-6">
        {ROOM_CARDS.map((card) => {
          const Icon = ROOM_ICONS[card.id] ?? Bath;
          return (
            <button
              key={card.id}
              type="button"
              disabled={!card.available}
              onClick={() => handleOpenRoom(card)}
              data-testid={`room-card-${card.id}`}
              className={`group flex min-h-[168px] flex-col justify-between rounded-card border p-5 text-left transition-all ${
                card.available
                  ? 'border-border bg-surface-elevated shadow-sm hover:border-brand/40 hover:shadow-md active:scale-[0.99]'
                  : 'cursor-not-allowed border-border/70 bg-surface-muted/60 opacity-80'
              }`}
            >
              <div className="flex w-full items-start justify-between gap-3">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                    card.available
                      ? 'bg-brand-soft text-ink'
                      : 'bg-surface-elevated text-ink-muted'
                  }`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    card.available
                      ? 'bg-brand text-white'
                      : 'bg-surface-elevated text-ink-muted'
                  }`}
                >
                  {card.badge}
                </span>
              </div>

              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-ink">{card.title}</h2>
                  <p className="mt-1 text-sm text-ink-muted">{card.subtitle}</p>
                </div>
                {card.available && (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink transition-transform group-hover:translate-x-0.5">
                    <ArrowRight className="h-5 w-5" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
