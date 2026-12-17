import { useEffect, useState } from 'react';
import { RoomEditorScreen } from './components/editor/RoomEditorScreen';
import { QuickDesignScreen } from './components/catalog/QuickDesignScreen';
import { HomeScreen } from './components/home/HomeScreen';
import { AppShell } from './components/layout/AppShell';
import { CustomSpaceWizard } from './features/custom-spaces/components/CustomSpaceWizard';
import { SharedPresentationView } from './features/custom-spaces/components/SharedPresentationView';
import { useCustomSpaceStore } from './features/custom-spaces/store/useCustomSpaceStore';
import { PlaceholderTab } from './pages/PlaceholderTab';
import { ProjectsPage } from './pages/ProjectsPage';
import { useTileStore } from './store/useTileStore';

function getShareIdFromHash(): string | null {
  const hash = window.location.hash;
  if (hash.startsWith('#/share/')) {
    return hash.slice('#/share/'.length).trim() || null;
  }
  return null;
}

export default function App() {
  const activeTab = useTileStore((s) => s.activeTab);
  const activeRoomId = useTileStore((s) => s.activeRoomId);
  const quickDesignOpen = useTileStore((s) => s.quickDesignOpen);
  const customSpacesOpen = useCustomSpaceStore((s) => s.isOpen);
  const [shareId, setShareId] = useState<string | null>(() => getShareIdFromHash());

  useEffect(() => {
    const onHashChange = () => setShareId(getShareIdFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const roomParam = new URLSearchParams(window.location.search).get('room');
    if (roomParam) {
      useTileStore.getState().openRoom(roomParam);
    }
  }, []);

  if (shareId) {
    return (
      <SharedPresentationView
        shareId={shareId}
        onExit={() => {
          window.location.hash = '';
          setShareId(null);
        }}
      />
    );
  }

  const inCustomSpaces = activeTab === 'home' && customSpacesOpen;
  const inQuickDesign = activeTab === 'home' && !inCustomSpaces && activeRoomId !== null && quickDesignOpen;
  const inRoomEditor = activeTab === 'home' && !inCustomSpaces && activeRoomId !== null && !quickDesignOpen;

  return (
    <AppShell
      hideTabBar={inRoomEditor || inCustomSpaces || inQuickDesign}
      hideHeader={inRoomEditor || inCustomSpaces || inQuickDesign}
    >
      {inCustomSpaces && <CustomSpaceWizard />}
      {inQuickDesign && <QuickDesignScreen />}
      {inRoomEditor && <RoomEditorScreen />}
      {!inRoomEditor && !inCustomSpaces && !inQuickDesign && activeTab === 'home' && <HomeScreen />}
      {!inRoomEditor && !inCustomSpaces && !inQuickDesign && activeTab === 'projects' && <ProjectsPage />}
      {!inRoomEditor && !inCustomSpaces && !inQuickDesign && activeTab === 'videos' && (
        <PlaceholderTab
          title="Fly-through Videos"
          description="Record and export 3D camera fly-through videos from Create your own spaces."
        />
      )}
      {!inRoomEditor && !inCustomSpaces && !inQuickDesign && activeTab === 'templates' && (
        <PlaceholderTab
          title="Room Templates"
          description="Browse Bathroom, Bedroom, Kitchen, Living, Balcony, Parking & Elevation templates."
        />
      )}
      {!inRoomEditor && !inCustomSpaces && !inQuickDesign && activeTab === 'renders' && (
        <PlaceholderTab
          title="High-Res Renders"
          description="Capture and share photorealistic snapshots with customers."
        />
      )}
    </AppShell>
  );
}
