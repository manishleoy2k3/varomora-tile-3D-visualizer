import { useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Download,
  History,
  Lock,
  MessageCircle,
  Save,
  Sun,
  Unlock,
  Video,
} from 'lucide-react';
import { LIGHTING_PRESETS } from '../constants/spaces';
import { useCustomSpaceStore } from '../store/useCustomSpaceStore';
import type { CustomSpaceCanvasHandle } from '../three/CustomSpaceCanvas';
import type { CameraPresetId } from '../types';

const CAMERA_PRESETS: { id: CameraPresetId; label: string }[] = [
  { id: 'orbit', label: 'Orbit' },
  { id: '360', label: '360° Spin' },
  { id: 'walkthrough', label: 'Walkthrough' },
  { id: 'isometric', label: 'Isometric' },
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
];

export function PreviewSharePanel({
  canvasRef,
}: {
  canvasRef: React.RefObject<CustomSpaceCanvasHandle | null>;
}) {
  const project = useCustomSpaceStore((s) => s.activeProject);
  const setLighting = useCustomSpaceStore((s) => s.setLighting);
  const setCameraPreset = useCustomSpaceStore((s) => s.setCameraPreset);
  const saveProject = useCustomSpaceStore((s) => s.saveProject);
  const saveProjectAs = useCustomSpaceStore((s) => s.saveProjectAs);
  const createVersionSnapshot = useCustomSpaceStore((s) => s.createVersionSnapshot);
  const restoreVersion = useCustomSpaceStore((s) => s.restoreVersion);
  const updateSharingSettings = useCustomSpaceStore((s) => s.updateSharingSettings);

  const [projectName, setProjectName] = useState(project?.name ?? '');
  const [customerName, setCustomerName] = useState(project?.customerName ?? '');
  const [copiedLink, setCopiedLink] = useState(false);
  const [renderingImg, setRenderingImg] = useState(false);
  const [recordingVid, setRecordingVid] = useState(false);
  const [capturedImgUrl, setCapturedImgUrl] = useState<string | null>(null);
  const [capturedVideoUrl, setCapturedVideoUrl] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);

  if (!project) return null;

  const shareUrl = `${window.location.origin}${window.location.pathname}#/share/${project.sharingSettings.shareId}`;

  const handleSave = () => {
    saveProject(projectName, customerName);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  const handleRenderImage = async (width: number, height: number) => {
    if (!canvasRef.current) return;
    setRenderingImg(true);
    try {
      const dataUrl = await canvasRef.current.captureSnapshot(width, height);
      if (dataUrl) setCapturedImgUrl(dataUrl);
    } finally {
      setRenderingImg(false);
    }
  };

  const handleRecordVideo = async () => {
    if (!canvasRef.current) return;
    setRecordingVid(true);
    try {
      const blob = await canvasRef.current.recordWalkthroughVideo(5500);
      if (blob) {
        const url = URL.createObjectURL(blob);
        setCapturedVideoUrl(url);
      }
    } finally {
      setRecordingVid(false);
    }
  };

  const handleCopyShareLink = async () => {
    saveProject(projectName, customerName);
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback ignored in headless mode
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleWhatsAppShare = () => {
    saveProject(projectName, customerName);
    const text = encodeURIComponent(
      `Check out this Varmora 3D Space Design: "${project.name}"\nView in 3D: ${shareUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, '-')}.varmora.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Lighting Presets (8 established presets) */}
      <div>
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          <Sun className="h-3.5 w-3.5" />
          Lighting Preset
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {LIGHTING_PRESETS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLighting(l.id)}
              data-testid={`lighting-${l.id}`}
              className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                project.lighting === l.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-border bg-surface text-ink hover:border-brand/50'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Camera Views */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            Camera & Walkthrough
          </span>
          <button
            type="button"
            onClick={() => canvasRef.current?.resetCamera()}
            className="text-[11px] font-medium text-brand hover:underline"
          >
            Reset View
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {CAMERA_PRESETS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCameraPreset(c.id)}
              data-testid={`camera-${c.id}`}
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium ${
                project.camera.preset === c.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-border bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* High-Res Still Renders & Video Walkthrough */}
      <div className="space-y-2 rounded-xl border border-border bg-surface p-3">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          Renders & Video Output
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={renderingImg}
            onClick={() => handleRenderImage(1920, 1080)}
            data-testid="render-hd-btn"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-surface-elevated px-2 py-1.5 text-[11px] font-medium text-ink hover:border-brand"
          >
            <Camera className="h-3.5 w-3.5" />
            {renderingImg ? 'Rendering…' : 'HD Render (1080p)'}
          </button>
          <button
            type="button"
            disabled={renderingImg}
            onClick={() => handleRenderImage(3840, 2160)}
            data-testid="render-4k-btn"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-surface-elevated px-2 py-1.5 text-[11px] font-medium text-ink hover:border-brand"
          >
            <Camera className="h-3.5 w-3.5" />
            4K Render
          </button>
        </div>

        <button
          type="button"
          disabled={recordingVid}
          onClick={handleRecordVideo}
          data-testid="record-video-btn"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          <Video className="h-3.5 w-3.5" />
          {recordingVid ? 'Recording 5.5s Walkthrough…' : 'Generate Video Walkthrough'}
        </button>

        {capturedImgUrl && (
          <div className="space-y-1.5 pt-1">
            <img
              src={capturedImgUrl}
              alt="Rendered preview"
              className="w-full rounded-lg border border-border object-cover"
            />
            <a
              href={capturedImgUrl}
              download={`${project.name.toLowerCase().replace(/\s+/g, '-')}-render.png`}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white"
            >
              <Download className="h-3.5 w-3.5" /> Download Render PNG
            </a>
          </div>
        )}

        {capturedVideoUrl && (
          <div className="space-y-1.5 pt-1">
            <video
              src={capturedVideoUrl}
              controls
              className="w-full rounded-lg border border-border"
            />
            <a
              href={capturedVideoUrl}
              download={`${project.name.toLowerCase().replace(/\s+/g, '-')}-walkthrough.webm`}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white"
            >
              <Download className="h-3.5 w-3.5" /> Download Walkthrough Video
            </a>
          </div>
        )}
      </div>

      {/* Save, Versioning & Export */}
      <div className="space-y-2 rounded-xl border border-border bg-surface p-3">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          Save & Version History
        </span>
        <input
          type="text"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="Project Name"
          data-testid="custom-project-name"
          className="w-full rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
        />
        <input
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="Customer Name (optional)"
          className="w-full rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs text-ink"
        />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleSave}
            data-testid="custom-save-btn"
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-brand px-2.5 py-1.5 text-xs font-medium text-white hover:bg-brand-hover"
          >
            {saveToast ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {saveToast ? 'Saved!' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => saveProjectAs(`${projectName || project.name} (Copy)`)}
            className="rounded-lg border border-border bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink hover:border-brand"
          >
            Save As Copy
          </button>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => createVersionSnapshot()}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-surface-elevated px-2 py-1 text-[11px] font-medium text-ink"
          >
            <History className="h-3 w-3" /> Save Snapshot
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-surface-elevated px-2 py-1 text-[11px] font-medium text-ink"
          >
            <Download className="h-3 w-3" /> Export JSON
          </button>
        </div>

        {project.versions.length > 0 && (
          <div className="max-h-24 space-y-1 overflow-y-auto pt-1">
            {project.versions.map((v) => (
              <div
                key={v.versionId}
                className="flex items-center justify-between rounded bg-surface-elevated px-2 py-1 text-[10px]"
              >
                <span>
                  {v.label} • {new Date(v.savedAt).toLocaleTimeString()}
                </span>
                <button
                  type="button"
                  onClick={() => restoreVersion(v.versionId)}
                  className="font-semibold text-brand hover:underline"
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* WhatsApp & Public/Private Link Sharing */}
      <div className="space-y-2 rounded-xl border border-border bg-surface p-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            Customer Sharing
          </span>
          <button
            type="button"
            onClick={() =>
              updateSharingSettings({ revoked: !project.sharingSettings.revoked })
            }
            className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-ink"
          >
            {project.sharingSettings.revoked ? (
              <>
                <Lock className="h-3 w-3 text-red-600" /> Revoked
              </>
            ) : (
              <>
                <Unlock className="h-3 w-3 text-emerald-600" /> Active Link
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleCopyShareLink}
            data-testid="copy-share-link-btn"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-surface-elevated px-2.5 py-2 text-xs font-medium text-ink hover:border-brand"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLink ? 'Copied!' : 'Copy Link'}
          </button>
          <button
            type="button"
            onClick={handleWhatsAppShare}
            data-testid="whatsapp-share-btn"
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#25D366] px-2.5 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
}
