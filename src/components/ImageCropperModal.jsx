import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  FlipHorizontal2,
  FlipVertical2,
  Grid3X3,
  Maximize2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
  ArrowLeftRight,
  SkipForward,
} from 'lucide-react';
import InAppPreviewCards from './cropper/InAppPreviewCards';
import { getCropProfile } from '../utils/imageCropProfiles';

const MAX_WORKING_EDGE = 2200;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function getFileExtension(mimeType) {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
}

function buildCroppedFilename(originalName = 'image.jpg', mimeType = 'image/jpeg') {
  const base = String(originalName || 'image')
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'cropped-image';
  return `${base}-cropped.${getFileExtension(mimeType)}`;
}

function computeInitialCrop(srcW, srcH, ratio) {
  if (!srcW || !srcH) return { x: 0.05, y: 0.05, width: 0.9, height: 0.9 };
  if (!ratio) {
    return { x: 0.05, y: 0.05, width: 0.9, height: 0.9 };
  }

  const srcRatio = srcW / srcH;
  let w;
  let h;
  if (srcRatio > ratio) {
    h = 0.88;
    w = (h * srcH * ratio) / srcW;
    if (w > 0.92) {
      w = 0.92;
      h = (w * srcW) / (ratio * srcH);
    }
  } else {
    w = 0.88;
    h = (w * srcW) / (ratio * srcH);
    if (h > 0.92) {
      h = 0.92;
      w = (h * srcH * ratio) / srcW;
    }
  }
  w = clamp(w, 0.1, 1);
  h = clamp(h, 0.1, 1);
  return {
    x: (1 - w) / 2,
    y: (1 - h) / 2,
    width: w,
    height: h,
  };
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image for cropping'));
    img.src = src;
  });
}

export default function ImageCropperModal({
  isOpen,
  file = null,
  files = null,
  profileKey = 'media-music',
  sampleTitle = '',
  sampleSubtitle = '',
  accentColor = '#FF725E',
  onClose,
  onConfirm,
  onConfirmBatch,
}) {
  const queue = useMemo(() => {
    if (Array.isArray(files) && files.length > 0) return files;
    if (file) return [file];
    return [];
  }, [file, files]);

  const [queueIndex, setQueueIndex] = useState(0);
  const [completedBatch, setCompletedBatch] = useState([]);
  const currentItem = queue[queueIndex] || null;
  const isBatch = queue.length > 1;

  const profile = useMemo(() => getCropProfile(profileKey), [profileKey]);

  const [loadedImage, setLoadedImage] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState(profile.defaultPresetId);
  const [orientationSwapped, setOrientationSwapped] = useState(false);

  const [baseRotation, setBaseRotation] = useState(0); // 0, 90, 180, 270
  const [fineRotation, setFineRotation] = useState(0); // -45 .. 45
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [circlePngCutout, setCirclePngCutout] = useState(false);
  const [outputFormat, setOutputFormat] = useState('auto'); // 'auto' | 'image/jpeg' | 'image/webp' | 'image/png'
  const [quality, setQuality] = useState(92);
  const [bgColor, setBgColor] = useState('#0B1018');

  const [crop, setCrop] = useState({ x: 0.05, y: 0.05, width: 0.9, height: 0.9 });
  const [transformedSize, setTransformedSize] = useState({ width: 800, height: 800 });
  const [viewportSize, setViewportSize] = useState({ width: 520, height: 320 });
  const [livePreviewUrl, setLivePreviewUrl] = useState('');
  const [exporting, setExporting] = useState(false);

  const transformedCanvasRef = useRef(null);
  const displayCanvasRef = useRef(null);
  const stageViewportRef = useRef(null);
  const stageWrapperRef = useRef(null);
  const dragStateRef = useRef(null);

  const activePreset = useMemo(() => {
    return (
      profile.presets.find((p) => p.id === selectedPresetId) ||
      profile.presets[0] ||
      { id: 'free', label: 'Freeform', ratio: null, shape: 'square' }
    );
  }, [profile.presets, selectedPresetId]);

  const activeRatio = useMemo(() => {
    if (!activePreset.ratio) return null;
    if (activePreset.ratio === 1) return 1;
    return orientationSwapped ? 1 / activePreset.ratio : activePreset.ratio;
  }, [activePreset.ratio, orientationSwapped]);

  const activeRatioRef = useRef(activeRatio);
  activeRatioRef.current = activeRatio;

  const isCircleOverlay = activePreset.shape === 'circle';

  const resetTransforms = useCallback((imgWidth, imgHeight, ratioOverride) => {
    setBaseRotation(0);
    setFineRotation(0);
    setFlipH(false);
    setFlipV(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setCirclePngCutout(false);
    setOutputFormat('auto');
    setQuality(92);
    const nextRatio = ratioOverride !== undefined ? ratioOverride : activeRatioRef.current;
    if (ratioOverride !== undefined) {
      setOrientationSwapped(false);
    }
    if (imgWidth && imgHeight) {
      setCrop(computeInitialCrop(imgWidth, imgHeight, nextRatio));
    }
  }, []);

  // Reset queue index when modal opens with new files
  useEffect(() => {
    if (!isOpen) return;
    setQueueIndex(0);
    setCompletedBatch([]);
    setSelectedPresetId(profile.defaultPresetId);
    setOrientationSwapped(false);
  }, [isOpen, profile.defaultPresetId, queue]);

  // Load current item (File/Blob/URL) — only runs when modal opens, item changes, or profile changes
  useEffect(() => {
    if (!isOpen || !currentItem) {
      setLoadedImage(null);
      setLivePreviewUrl('');
      setLoadError('');
      return undefined;
    }

    let revoked = false;
    let objectUrl = '';
    setLoadError('');

    const sourceUrl =
      typeof currentItem === 'string'
        ? currentItem
        : (objectUrl = URL.createObjectURL(currentItem));

    loadImageElement(sourceUrl)
      .then((img) => {
        if (revoked) return;
        setLoadedImage(img);
        const defaultPreset =
          profile.presets.find((p) => p.id === profile.defaultPresetId) || profile.presets[0];
        setSelectedPresetId(defaultPreset?.id || 'free');
        resetTransforms(img.naturalWidth, img.naturalHeight, defaultPreset?.ratio ?? null);
      })
      .catch((err) => {
        if (revoked) return;
        setLoadError(err?.message || 'Could not load image for cropping.');
      });

    return () => {
      revoked = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isOpen, currentItem, profile, resetTransforms]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !exporting) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, exporting, onClose]);

  // Render transformed image (rotation + flip) into offscreen canvas & visible canvas
  useEffect(() => {
    if (!loadedImage) return;

    const natW = loadedImage.naturalWidth || 1;
    const natH = loadedImage.naturalHeight || 1;
    const scaleDown = Math.min(1, MAX_WORKING_EDGE / Math.max(natW, natH));
    const drawW = Math.max(1, Math.round(natW * scaleDown));
    const drawH = Math.max(1, Math.round(natH * scaleDown));

    const totalDeg = baseRotation + fineRotation;
    const rad = (totalDeg * Math.PI) / 180;
    const isQuarterSwap = Math.abs(baseRotation) % 180 === 90;

    let canvasW;
    let canvasH;
    if (fineRotation === 0) {
      canvasW = isQuarterSwap ? drawH : drawW;
      canvasH = isQuarterSwap ? drawW : drawH;
    } else {
      const cos = Math.abs(Math.cos(rad));
      const sin = Math.abs(Math.sin(rad));
      canvasW = Math.max(1, Math.round(drawW * cos + drawH * sin));
      canvasH = Math.max(1, Math.round(drawW * sin + drawH * cos));
    }

    const offscreen = transformedCanvasRef.current || document.createElement('canvas');
    offscreen.width = canvasW;
    offscreen.height = canvasH;
    transformedCanvasRef.current = offscreen;

    const ctx = offscreen.getContext('2d');
    ctx.clearRect(0, 0, canvasW, canvasH);
    if (bgColor !== 'transparent') {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    ctx.save();
    ctx.translate(canvasW / 2, canvasH / 2);
    ctx.rotate(rad);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(loadedImage, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    setTransformedSize({ width: canvasW, height: canvasH });

    const disp = displayCanvasRef.current;
    if (disp) {
      disp.width = canvasW;
      disp.height = canvasH;
      const dCtx = disp.getContext('2d');
      dCtx.clearRect(0, 0, canvasW, canvasH);
      dCtx.drawImage(offscreen, 0, 0);
    }
  }, [loadedImage, baseRotation, fineRotation, flipH, flipV, bgColor]);

  // Re-fit crop box when aspect preset or transformed dimensions change drastically
  const handleSelectPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setOrientationSwapped(false);
    if (preset.id !== 'circle') {
      setCirclePngCutout(false);
    }
    if (preset.ratio && transformedSize.width && transformedSize.height) {
      setCrop(computeInitialCrop(transformedSize.width, transformedSize.height, preset.ratio));
    }
  };

  const handleSwapOrientation = () => {
    if (!activePreset.ratio || activePreset.ratio === 1) return;
    const nextSwapped = !orientationSwapped;
    setOrientationSwapped(nextSwapped);
    const nextRatio = nextSwapped ? 1 / activePreset.ratio : activePreset.ratio;
    setCrop(computeInitialCrop(transformedSize.width, transformedSize.height, nextRatio));
  };

  const handleRotate90 = (delta) => {
    setBaseRotation((prev) => (prev + delta + 360) % 360);
    setCrop((prev) => {
      // Keep aspect valid after 90deg swap
      const nextW = transformedSize.height;
      const nextH = transformedSize.width;
      return activeRatio
        ? computeInitialCrop(nextW, nextH, activeRatio)
        : { x: prev.y, y: prev.x, width: prev.height, height: prev.width };
    });
  };

  // Generate live preview data URL for the In-App Preview panel
  useEffect(() => {
    const srcCanvas = transformedCanvasRef.current;
    if (!srcCanvas || !transformedSize.width || !transformedSize.height) return undefined;

    const timer = setTimeout(() => {
      const sx = clamp(Math.round(crop.x * srcCanvas.width), 0, srcCanvas.width - 1);
      const sy = clamp(Math.round(crop.y * srcCanvas.height), 0, srcCanvas.height - 1);
      const sw = clamp(Math.round(crop.width * srcCanvas.width), 1, srcCanvas.width - sx);
      const sh = clamp(Math.round(crop.height * srcCanvas.height), 1, srcCanvas.height - sy);

      const previewMax = 420;
      const scale = Math.min(1, previewMax / Math.max(sw, sh));
      const pw = Math.max(1, Math.round(sw * scale));
      const ph = Math.max(1, Math.round(sh * scale));

      const pCanvas = document.createElement('canvas');
      pCanvas.width = pw;
      pCanvas.height = ph;
      const pCtx = pCanvas.getContext('2d');
      pCtx.imageSmoothingEnabled = true;
      pCtx.imageSmoothingQuality = 'high';
      pCtx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, pw, ph);

      setLivePreviewUrl(pCanvas.toDataURL('image/jpeg', 0.85));
    }, 35);

    return () => clearTimeout(timer);
  }, [crop, transformedSize, baseRotation, fineRotation, flipH, flipV, bgColor]);

  // Pointer drag/resize handlers for crop box & pan
  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerMove = (e) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      e.preventDefault();

      const dxClient = e.clientX - ds.startX;
      const dyClient = e.clientY - ds.startY;

      if (ds.mode === 'pan') {
        const maxPanX = ((ds.zoom - 1) * ds.stageW) / 2 + 80;
        const maxPanY = ((ds.zoom - 1) * ds.stageH) / 2 + 80;
        setPan({
          x: clamp(ds.startPan.x + dxClient, -maxPanX, maxPanX),
          y: clamp(ds.startPan.y + dyClient, -maxPanY, maxPanY),
        });
        return;
      }

      const dx = dxClient / (ds.stageW * ds.zoom);
      const dy = dyClient / (ds.stageH * ds.zoom);
      const minW = Math.min(0.4, 48 / Math.max(1, ds.srcW));
      const minH = Math.min(0.4, 48 / Math.max(1, ds.srcH));

      const s = ds.startCrop;
      if (ds.mode === 'move') {
        setCrop({
          x: clamp(s.x + dx, 0, 1 - s.width),
          y: clamp(s.y + dy, 0, 1 - s.height),
          width: s.width,
          height: s.height,
        });
        return;
      }

      // Resizing edges/corners
      let left = s.x;
      let top = s.y;
      let right = s.x + s.width;
      let bottom = s.y + s.height;

      const hasW = ds.mode.includes('w');
      const hasE = ds.mode.includes('e');
      const hasN = ds.mode.includes('n');
      const hasS = ds.mode.includes('s');

      if (hasW) left = clamp(s.x + dx, 0, right - minW);
      if (hasE) right = clamp(s.x + s.width + dx, left + minW, 1);
      if (hasN) top = clamp(s.y + dy, 0, bottom - minH);
      if (hasS) bottom = clamp(s.y + s.height + dy, top + minH, 1);

      let nextW = right - left;
      let nextH = bottom - top;

      if (ds.ratio) {
        const srcAspect = ds.srcW / ds.srcH;
        const normRatio = ds.ratio / srcAspect; // normalized width / normalized height

        if (hasN || hasS) {
          if (!hasW && !hasE) {
            // Pure top/bottom handle: center X around original center
            const cx = s.x + s.width / 2;
            nextW = nextH * normRatio;
            if (nextW > 1) {
              nextW = 1;
              nextH = nextW / normRatio;
            }
            left = clamp(cx - nextW / 2, 0, 1 - nextW);
            right = left + nextW;
            if (hasN) top = bottom - nextH;
            else bottom = top + nextH;
          } else {
            // Corner handle: drive from width unless vertical delta dominates
            const wFromH = nextH * normRatio;
            const hFromW = nextW / normRatio;
            if (Math.abs(dy) > Math.abs(dx)) {
              nextW = wFromH;
              if (hasW) {
                left = right - nextW;
                if (left < 0) {
                  left = 0;
                  nextW = right;
                  nextH = nextW / normRatio;
                  if (hasN) top = bottom - nextH;
                  else bottom = top + nextH;
                }
              } else {
                right = left + nextW;
                if (right > 1) {
                  right = 1;
                  nextW = 1 - left;
                  nextH = nextW / normRatio;
                  if (hasN) top = bottom - nextH;
                  else bottom = top + nextH;
                }
              }
            } else {
              nextH = hFromW;
              if (hasN) {
                top = bottom - nextH;
                if (top < 0) {
                  top = 0;
                  nextH = bottom;
                  nextW = nextH * normRatio;
                  if (hasW) left = right - nextW;
                  else right = left + nextW;
                }
              } else {
                bottom = top + nextH;
                if (bottom > 1) {
                  bottom = 1;
                  nextH = 1 - top;
                  nextW = nextH * normRatio;
                  if (hasW) left = right - nextW;
                  else right = left + nextW;
                }
              }
            }
          }
        } else if (hasW || hasE) {
          // Pure left/right handle: center Y around original center
          const cy = s.y + s.height / 2;
          nextH = nextW / normRatio;
          if (nextH > 1) {
            nextH = 1;
            nextW = nextH * normRatio;
          }
          top = clamp(cy - nextH / 2, 0, 1 - nextH);
          bottom = top + nextH;
          if (hasW) left = right - nextW;
          else right = left + nextW;
        }
      }

      setCrop({
        x: clamp(left, 0, 1 - minW),
        y: clamp(top, 0, 1 - minH),
        width: clamp(right - left, minW, 1 - clamp(left, 0, 1 - minW)),
        height: clamp(bottom - top, minH, 1 - clamp(top, 0, 1 - minH)),
      });
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isOpen]);

  const startDrag = (e, mode) => {
    e.stopPropagation();
    e.preventDefault();
    const stageEl = stageWrapperRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    const stageW = rect.width / zoom || 1;
    const stageH = rect.height / zoom || 1;
    dragStateRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
      startPan: { ...pan },
      stageW,
      stageH,
      zoom,
      srcW: transformedSize.width,
      srcH: transformedSize.height,
      ratio: activeRatio,
    };
  };

  // Track viewport size so stageWrapperRef fits any image aspect ratio without CSS squashing
  useEffect(() => {
    const el = stageViewportRef.current;
    if (!isOpen || !el) return undefined;
    const updateSize = () => {
      const availW = Math.max(120, el.clientWidth - 24);
      const availH = Math.max(120, el.clientHeight - 24);
      setViewportSize({ width: availW, height: availH });
    };
    updateSize();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen]);

  // Non-passive wheel zoom on the stage viewport so scrolling never leaks or warns
  useEffect(() => {
    const el = stageViewportRef.current;
    if (!isOpen || !el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      setZoom((prev) => {
        const next = clamp(Number((prev + delta).toFixed(2)), 1, 3);
        if (next === 1) setPan({ x: 0, y: 0 });
        return next;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [isOpen]);

  const outputPixels = useMemo(() => {
    const rawW = Math.max(1, Math.round(crop.width * transformedSize.width));
    const rawH = Math.max(1, Math.round(crop.height * transformedSize.height));
    const scale = Math.min(
      1,
      (profile.maxOutputWidth || 1600) / rawW,
      (profile.maxOutputHeight || 1600) / rawH
    );
    return {
      width: Math.max(1, Math.round(rawW * scale)),
      height: Math.max(1, Math.round(rawH * scale)),
    };
  }, [crop, transformedSize, profile.maxOutputWidth, profile.maxOutputHeight]);

  const resolveMimeType = () => {
    if (circlePngCutout && isCircleOverlay) return 'image/png';
    if (outputFormat !== 'auto') return outputFormat;
    if (currentItem && typeof currentItem !== 'string') {
      if (currentItem.type === 'image/png') return 'image/png';
      if (currentItem.type === 'image/webp') return 'image/webp';
    }
    return 'image/jpeg';
  };

  const renderCroppedFile = () =>
    new Promise((resolve, reject) => {
      const srcCanvas = transformedCanvasRef.current;
      if (!srcCanvas) {
        reject(new Error('Image is not ready yet.'));
        return;
      }

      const sx = clamp(Math.round(crop.x * srcCanvas.width), 0, srcCanvas.width - 1);
      const sy = clamp(Math.round(crop.y * srcCanvas.height), 0, srcCanvas.height - 1);
      const sw = clamp(Math.round(crop.width * srcCanvas.width), 1, srcCanvas.width - sx);
      const sh = clamp(Math.round(crop.height * srcCanvas.height), 1, srcCanvas.height - sy);

      const outW = outputPixels.width;
      const outH = outputPixels.height;
      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const ctx = outCanvas.getContext('2d');

      const mime = resolveMimeType();
      if (mime !== 'image/png') {
        ctx.fillStyle = bgColor === 'transparent' ? '#0B1018' : bgColor;
        ctx.fillRect(0, 0, outW, outH);
      }

      if (circlePngCutout && isCircleOverlay && mime === 'image/png') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(outW / 2, outH / 2, Math.min(outW, outH) / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

      if (circlePngCutout && isCircleOverlay && mime === 'image/png') {
        ctx.restore();
      }

      const originalName =
        typeof currentItem === 'string' ? 'image.jpg' : currentItem?.name || 'image.jpg';
      const outName = buildCroppedFilename(originalName, mime);

      outCanvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Failed to generate cropped image.'));
            return;
          }
          const croppedFile = new File([blob], outName, {
            type: mime,
            lastModified: Date.now(),
          });
          resolve(croppedFile);
        },
        mime,
        mime === 'image/png' ? undefined : quality / 100
      );
    });

  const handleConfirm = async () => {
    setExporting(true);
    try {
      const croppedFile = await renderCroppedFile();
      if (isBatch) {
        const nextBatch = [...completedBatch, croppedFile];
        if (queueIndex + 1 < queue.length) {
          setCompletedBatch(nextBatch);
          setQueueIndex((i) => i + 1);
        } else {
          onConfirmBatch?.(nextBatch);
          onClose?.();
        }
      } else {
        onConfirm?.(croppedFile);
        onClose?.();
      }
    } catch (err) {
      setLoadError(err?.message || 'Could not export cropped image.');
    } finally {
      setExporting(false);
    }
  };

  const handleSkipRemainingBatch = () => {
    if (!isBatch) return;
    const remaining = queue.slice(queueIndex).filter((f) => typeof f !== 'string');
    onConfirmBatch?.([...completedBatch, ...remaining]);
    onClose?.();
  };

  const stageBoxStyle = useMemo(() => {
    const srcW = transformedSize.width || 1;
    const srcH = transformedSize.height || 1;
    const scale = Math.min(viewportSize.width / srcW, viewportSize.height / srcH);
    return {
      width: `${Math.max(40, Math.round(srcW * scale))}px`,
      height: `${Math.max(40, Math.round(srcH * scale))}px`,
    };
  }, [transformedSize, viewportSize]);

  if (!isOpen || typeof document === 'undefined') return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 font-inter"
      role="dialog"
      aria-modal="true"
      aria-label={profile.title}
    >
      <div className="w-full max-w-6xl max-h-[94vh] bg-[#0D111A] border border-gray-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-gray-800 bg-[#080B11] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold font-lexend text-white truncate">
                {profile.title}
              </h2>
              {isBatch && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FF725E]/20 text-[#FF8675] border border-[#FF725E]/40">
                  Photo {queueIndex + 1} of {queue.length}
                </span>
              )}
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-gray-300">
                {outputPixels.width} × {outputPixels.height} px
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-[#FF8675]">
                {activePreset.ratio === null
                  ? 'Freeform (Unlocked)'
                  : orientationSwapped && activePreset.label.includes(':')
                  ? activePreset.label.replace(/(\d+):(\d+)/, '$2:$1')
                  : activePreset.label}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5 truncate">{profile.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => !exporting && onClose?.()}
            className="p-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
            title="Cancel cropping"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Crop Workspace + Live Mobile App Preview */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 min-h-0">
          {/* Left: Interactive Cropper & Toolbar (7 cols) */}
          <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-gray-800">
            {/* Aspect Ratio Presets */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {profile.presets.map((preset) => {
                  const active = preset.id === activePreset.id;
                  const displayLabel =
                    active && orientationSwapped && preset.label.includes(':')
                      ? preset.label.replace(/(\d+):(\d+)/, '$2:$1')
                      : preset.label;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-[#FF725E] border-[#FF725E] text-white shadow-sm shadow-[#FF725E]/30'
                          : 'bg-gray-900/80 border-gray-800 text-gray-300 hover:border-gray-700 hover:text-white'
                      }`}
                    >
                      {displayLabel}
                    </button>
                  );
                })}

                {activePreset.ratio && activePreset.ratio !== 1 && (
                  <button
                    type="button"
                    onClick={handleSwapOrientation}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1 transition-colors ${
                      orientationSwapped
                        ? 'bg-[#FF725E]/20 border-[#FF725E] text-[#FF8675]'
                        : 'bg-gray-900 border-gray-800 text-gray-300 hover:text-white'
                    }`}
                    title="Swap between vertical (Portrait) and horizontal (Landscape) for the selected ratio"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Portrait ↔ Landscape</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setCrop({ x: 0, y: 0, width: 1, height: 1 })}
                  className="ml-auto px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-900 border border-gray-800 text-gray-300 hover:text-white inline-flex items-center gap-1"
                  title="Expand crop box to cover the entire image"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Full</span>
                </button>
              </div>
              <p className="text-[11px] text-gray-400">
                {activePreset.ratio === null
                  ? 'Freeform active: width & height are unlocked — drag any corner or edge freely.'
                  : activePreset.ratio !== 1
                  ? `Locked to ${
                      orientationSwapped && activePreset.label.includes(':')
                        ? activePreset.label.replace(/(\d+):(\d+)/, '$2:$1')
                        : activePreset.label
                    }. Use Portrait ↔ Landscape to swap vertical/horizontal, or Freeform to unlock.`
                  : `Locked to ${activePreset.label}. Choose Freeform anytime to crop without ratio limits.`}
              </p>
            </div>

            {/* Interactive Stage */}
            <div
              ref={stageViewportRef}
              onPointerDown={(e) => {
                if (zoom > 1) startDrag(e, 'pan');
              }}
              className="relative flex-1 min-h-[290px] sm:min-h-[340px] max-h-[48vh] bg-[#05070B] border border-gray-800 rounded-xl overflow-hidden flex items-center justify-center p-3 select-none touch-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 0)',
                backgroundSize: '16px 16px',
              }}
            >
              {loadError ? (
                <div className="text-center p-6 space-y-2">
                  <p className="text-sm text-rose-400 font-semibold">{loadError}</p>
                  <p className="text-xs text-gray-400">
                    Try choosing a local JPG, PNG, or WebP file from your device.
                  </p>
                </div>
              ) : (
                <div
                  ref={stageWrapperRef}
                  onDoubleClick={() =>
                    resetTransforms(
                      loadedImage?.naturalWidth || 800,
                      loadedImage?.naturalHeight || 800
                    )
                  }
                  style={{
                    ...stageBoxStyle,
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="relative shadow-2xl shrink-0"
                >
                  <canvas
                    ref={displayCanvasRef}
                    className="w-full h-full block rounded-sm"
                  />

                  {/* Dimmed Outer Mask via 4 rects + Optional Circular Mask */}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: 'rgba(0,0,0,0.55)',
                      clipPath: `polygon(0% 0%, 0% 100%, ${crop.x * 100}% 100%, ${crop.x * 100}% ${
                        crop.y * 100
                      }%, ${(crop.x + crop.width) * 100}% ${crop.y * 100}%, ${
                        (crop.x + crop.width) * 100
                      }% ${(crop.y + crop.height) * 100}%, ${crop.x * 100}% ${
                        (crop.y + crop.height) * 100
                      }%, ${crop.x * 100}% 100%, 100% 100%, 100% 0%)`,
                    }}
                  />

                  {/* Active Crop Box */}
                  <div
                    onPointerDown={(e) => startDrag(e, 'move')}
                    style={{
                      left: `${crop.x * 100}%`,
                      top: `${crop.y * 100}%`,
                      width: `${crop.width * 100}%`,
                      height: `${crop.height * 100}%`,
                    }}
                    className="absolute border-2 border-[#FF725E] cursor-move shadow-[0_0_0_1px_rgba(255,255,255,0.4)]"
                  >
                    {/* Circular cutout guide for Circle 1:1 */}
                    {isCircleOverlay && (
                      <div
                        className="absolute inset-0 rounded-full border-2 border-dashed border-white/80 pointer-events-none"
                        style={{
                          boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.35)',
                        }}
                      />
                    )}

                    {/* Rule-of-thirds grid */}
                    {showGrid && (
                      <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute inset-y-0 left-1/3 w-px bg-white/30" />
                        <div className="absolute inset-y-0 left-2/3 w-px bg-white/30" />
                        <div className="absolute inset-x-0 top-1/3 h-px bg-white/30" />
                        <div className="absolute inset-x-0 top-2/3 h-px bg-white/30" />
                      </div>
                    )}

                    {/* 8 Resize Handles */}
                    {[
                      { dir: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                      { dir: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                      { dir: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                      { dir: 'e', cls: 'top-1/2 -translate-y-1/2 -right-1.5 cursor-ew-resize' },
                      { dir: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                      { dir: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                      { dir: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                      { dir: 'w', cls: 'top-1/2 -translate-y-1/2 -left-1.5 cursor-ew-resize' },
                    ].map((h) => (
                      <div
                        key={h.dir}
                        onPointerDown={(e) => startDrag(e, h.dir)}
                        className={`absolute w-3.5 h-3.5 bg-white border-2 border-[#FF725E] rounded-full shadow-md hover:scale-125 transition-transform ${h.cls}`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Transform Controls Toolbar */}
            <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-3 space-y-3">
              {/* Row 1: Quick Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRotate90(-90)}
                  className="px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-medium inline-flex items-center gap-1"
                  title="Rotate 90° Left"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>-90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRotate90(90)}
                  className="px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-medium inline-flex items-center gap-1"
                  title="Rotate 90° Right"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>+90°</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border ${
                    flipH
                      ? 'bg-[#FF725E]/20 border-[#FF725E] text-white'
                      : 'bg-gray-800 border-transparent text-gray-200 hover:bg-gray-700'
                  }`}
                  title="Flip Horizontal"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  <span>Flip H</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border ${
                    flipV
                      ? 'bg-[#FF725E]/20 border-[#FF725E] text-white'
                      : 'bg-gray-800 border-transparent text-gray-200 hover:bg-gray-700'
                  }`}
                  title="Flip Vertical"
                >
                  <FlipVertical2 className="w-3.5 h-3.5" />
                  <span>Flip V</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border ${
                    showGrid
                      ? 'bg-gray-700 border-gray-600 text-white'
                      : 'bg-gray-800 border-transparent text-gray-400 hover:text-white'
                  }`}
                  title="Toggle Rule-of-Thirds Grid"
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  <span>Grid</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    resetTransforms(
                      loadedImage?.naturalWidth || 800,
                      loadedImage?.naturalHeight || 800
                    )
                  }
                  className="ml-auto px-2.5 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 border border-gray-800 text-gray-400 hover:text-white text-xs font-medium"
                >
                  Reset All
                </button>
              </div>

              {/* Row 2: Zoom & Fine Straighten Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => clamp(Number((z - 0.15).toFixed(2)), 1, 3))}
                    className="p-1 text-gray-400 hover:text-white"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-gray-400 w-10">Zoom</span>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => {
                      const next = parseFloat(e.target.value);
                      setZoom(next);
                      if (next === 1) setPan({ x: 0, y: 0 });
                    }}
                    className="flex-1 accent-[#FF725E]"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => clamp(Number((z + 0.15).toFixed(2)), 1, 3))}
                    className="p-1 text-gray-400 hover:text-white"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-[11px] text-gray-300 w-10 text-right">
                    {zoom.toFixed(1)}x
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="text-gray-400 w-16">Straighten</span>
                  <input
                    type="range"
                    min="-45"
                    max="45"
                    step="1"
                    value={fineRotation}
                    onChange={(e) => setFineRotation(parseInt(e.target.value, 10))}
                    className="flex-1 accent-[#FF725E]"
                  />
                  <span className="font-mono text-[11px] text-gray-300 w-9 text-right">
                    {fineRotation}°
                  </span>
                </div>
              </div>

              {/* Row 3: Output Format, Quality & Fill */}
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-800/80 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400">Format:</span>
                  <select
                    value={outputFormat}
                    onChange={(e) => setOutputFormat(e.target.value)}
                    className="bg-gray-950 border border-gray-800 rounded-lg px-2 py-1 text-gray-200 focus:outline-none focus:border-[#FF725E]"
                  >
                    <option value="auto">Auto</option>
                    <option value="image/jpeg">JPEG</option>
                    <option value="image/webp">WebP</option>
                    <option value="image/png">PNG</option>
                  </select>
                </div>

                {outputFormat !== 'image/png' && !circlePngCutout && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-400">Quality:</span>
                    <input
                      type="range"
                      min="70"
                      max="100"
                      step="2"
                      value={quality}
                      onChange={(e) => setQuality(parseInt(e.target.value, 10))}
                      className="w-20 accent-[#FF725E]"
                    />
                    <span className="text-gray-300 font-mono">{quality}%</span>
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400">Bg Fill:</span>
                  {['#0B1018', '#000000', '#FFFFFF'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setBgColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-4 h-4 rounded-full border ${
                        bgColor === c ? 'border-[#FF725E] ring-2 ring-[#FF725E]/40' : 'border-gray-600'
                      }`}
                      title={`Fill rotated corners with ${c}`}
                    />
                  ))}
                </div>

                {isCircleOverlay && (
                  <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer ml-auto">
                    <input
                      type="checkbox"
                      checked={circlePngCutout}
                      onChange={(e) => setCirclePngCutout(e.target.checked)}
                      className="accent-[#FF725E]"
                    />
                    <span>Transparent Circle PNG</span>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Right: Live Mobile App Preview Panel (5 cols) */}
          <div className="lg:col-span-5 p-4 sm:p-5 bg-[#090D14] overflow-y-auto">
            <InAppPreviewCards
              previewUrl={livePreviewUrl}
              previewContext={profile.previewContext}
              sampleTitle={sampleTitle}
              sampleSubtitle={sampleSubtitle}
              accentColor={accentColor}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-gray-800 bg-[#080B11] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-gray-400">
            Tip: Drag inside the frame to reposition, drag corners/edges to resize, scroll to zoom.
          </p>

          <div className="flex items-center gap-2.5 ml-auto">
            {isBatch && (
              <button
                type="button"
                disabled={exporting}
                onClick={handleSkipRemainingBatch}
                className="px-3.5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-semibold text-gray-300 inline-flex items-center gap-1.5"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Skip Crop for Remaining</span>
              </button>
            )}

            <button
              type="button"
              disabled={exporting}
              onClick={() => onClose?.()}
              className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-semibold text-gray-300 hover:text-white"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={exporting || Boolean(loadError) || !loadedImage}
              onClick={handleConfirm}
              className="px-5 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] disabled:opacity-50 text-xs font-bold text-white shadow-lg shadow-[#FF725E]/25 inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>
                {exporting
                  ? 'Processing...'
                  : isBatch && queueIndex + 1 < queue.length
                  ? `Apply & Next (${queueIndex + 1}/${queue.length})`
                  : 'Apply Crop & Use Image'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
