import { Plus } from 'lucide-react';
import { useCustomSpaceStore } from '../../features/custom-spaces/store/useCustomSpaceStore';
import { useTileStore } from '../../store/useTileStore';
import type { RoomCardItem } from '../../types/room';

const ROOM_CARDS: RoomCardItem[] = [
  {
    id: 'custom-room',
    title: 'Create your own spaces',
    subtitle: 'Custom dimensions, tiles & 3D assets',
    available: true,
    badge: 'New',
  },
  {
    id: 'bathroom',
    title: 'Bathroom',
    subtitle: 'Modern sanctuary with vanity & tub',
    available: true,
    layoutUrl: '/layouts/bathroom_01.json',
    imageUrl: '/rooms/bathroom.jpg',
    badge: '3D Ready',
  },
  {
    id: 'living',
    title: 'Livingroom',
    subtitle: 'Large-format slabs & open flooring',
    available: true,
    layoutUrl: '/layouts/living_01.json',
    imageUrl: '/rooms/living.jpg',
    badge: '3D Ready',
  },
  {
    id: 'kitchen',
    title: 'Kitchen',
    subtitle: 'Backsplash, counter & floor tiles',
    available: true,
    layoutUrl: '/layouts/kitchen_01.json',
    imageUrl: '/rooms/kitchen.jpg',
    badge: '3D Ready',
  },
  {
    id: 'elevation',
    title: 'Elevation',
    subtitle: 'Exterior facade cladding',
    available: true,
    layoutUrl: '/layouts/elevation_01.json',
    imageUrl: '/rooms/elevation.jpg',
    badge: '3D Ready',
  },
  {
    id: 'bedroom',
    title: 'Bedroom',
    subtitle: 'Master suite floor & accent wall',
    available: true,
    layoutUrl: '/layouts/bedroom_01.json',
    imageUrl: '/rooms/bedroom.jpg',
    badge: '3D Ready',
  },
  {
    id: 'balcony',
    title: 'Balcony',
    subtitle: 'Outdoor anti-skid stone tiles',
    available: true,
    layoutUrl: '/layouts/balcony_01.json',
    imageUrl: '/rooms/balcony.jpg',
    badge: '3D Ready',
  },
  {
    id: 'parking',
    title: 'Parking',
    subtitle: 'Heavy-duty exterior pavers',
    available: true,
    layoutUrl: '/layouts/parking_01.json',
    imageUrl: '/rooms/parking.jpg',
    badge: '3D Ready',
  },
];

export function HomeScreen() {
  const openRoom = useTileStore((s) => s.openRoom);
  const loadRoomLayout = useTileStore((s) => s.loadRoomLayout);
  const loadCatalogue = useTileStore((s) => s.loadCatalogue);
  const loadAvailableLayouts = useTileStore((s) => s.loadAvailableLayouts);
  const openCreateSpaces = useCustomSpaceStore((s) => s.openCreateSpaces);

  const handleOpenRoom = async (card: RoomCardItem) => {
    if (card.id === 'custom-room') {
      openCreateSpaces();
      void loadCatalogue();
      return;
    }
    if (!card.available || !card.layoutUrl) return;
    openRoom(card.id);
    await Promise.all([
      loadCatalogue(),
      loadAvailableLayouts(card.id),
      loadRoomLayout(card.layoutUrl),
    ]);
  };

  return (
    <section className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
      <div className="mb-4 flex items-baseline justify-between sm:mb-6">
        <h1 className="text-lg font-semibold tracking-tight text-ink sm:text-2xl">Home</h1>
        <p className="hidden text-sm text-ink-muted sm:block">
          Select a space to visualize Tiles in 3D
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {ROOM_CARDS.map((card) => {
          const isCreateCard = card.id === 'custom-room';
          return (
            <button
              key={card.id}
              type="button"
              disabled={!card.available}
              onClick={() => handleOpenRoom(card)}
              data-testid={`room-card-${card.id}`}
              className={`group flex flex-col overflow-hidden rounded-card border bg-surface-elevated text-center transition-all ${
                card.available
                  ? 'border-border shadow-sm hover:border-brand/40 hover:shadow-md active:scale-[0.98]'
                  : 'cursor-not-allowed border-border/80 opacity-85'
              }`}
            >
              {isCreateCard ? (
                <div className="flex aspect-[16/10] w-full items-center justify-center bg-surface-muted/40">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-sm sm:h-14 sm:w-14">
                    <Plus className="h-6 w-6" />
                  </div>
                </div>
              ) : (
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
                  {card.imageUrl && (
                    <img
                      src={card.imageUrl}
                      alt={card.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  {card.badge && (
                    <span
                      className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide shadow-sm ${
                        card.available
                          ? 'bg-brand text-white'
                          : 'bg-surface-elevated/90 text-ink-muted backdrop-blur'
                      }`}
                    >
                      {card.badge}
                    </span>
                  )}
                </div>
              )}

              <div className="flex min-h-[44px] items-center justify-center px-2 py-2.5">
                <h2 className="truncate text-xs font-medium text-ink sm:text-sm">{card.title}</h2>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
