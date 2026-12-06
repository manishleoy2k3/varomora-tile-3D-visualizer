import { RoomEditorScreen } from './components/editor/RoomEditorScreen';
import { HomeScreen } from './components/home/HomeScreen';
import { AppShell } from './components/layout/AppShell';
import { PlaceholderTab } from './pages/PlaceholderTab';
import { useTileStore } from './store/useTileStore';

export default function App() {
  const activeTab = useTileStore((s) => s.activeTab);
  const activeRoomId = useTileStore((s) => s.activeRoomId);

  const inRoomEditor = activeTab === 'home' && activeRoomId !== null;

  return (
    <AppShell hideTabBar={inRoomEditor}>
      {inRoomEditor && <RoomEditorScreen />}
      {!inRoomEditor && activeTab === 'home' && <HomeScreen />}
      {!inRoomEditor && activeTab === 'projects' && (
        <PlaceholderTab
          title="Saved Projects"
          description="Save, rename, and reopen your tile designs in Phase 4."
        />
      )}
      {!inRoomEditor && activeTab === 'videos' && (
        <PlaceholderTab
          title="Fly-through Videos"
          description="Record and export 3D camera fly-through videos in Phase 5."
        />
      )}
      {!inRoomEditor && activeTab === 'templates' && (
        <PlaceholderTab
          title="Room Templates"
          description="Browse Bathroom, Bedroom, Kitchen, Living, Balcony, Parking & Elevation templates."
        />
      )}
      {!inRoomEditor && activeTab === 'renders' && (
        <PlaceholderTab
          title="High-Res Renders"
          description="Capture and share photorealistic snapshots with customers."
        />
      )}
    </AppShell>
  );
}
