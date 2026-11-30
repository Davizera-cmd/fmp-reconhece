import { useRef, useState, useCallback, useEffect } from "react";
import {
  Box,
  Button,
  Typography,
  Alert,
  Stack,
  IconButton,
  Paper,
  Tooltip,
  Chip,
} from "@mui/material";
import {
  PhotoCamera,
  Refresh,
  UploadFile,
  FlashOn,
  FlashOff,
  WbSunny,
  Nightlight,
  CheckCircle,
} from "@mui/icons-material";
import { Person } from "@/data/persons";
import { distanceToSimilarityPercent } from "@/lib/faceDescriptorSimilarity";

export interface FaceResult {
  person: Person | null;
  distance: number | null;
  box: { x: number; y: number; width: number; height: number };
}

const ACCEPTED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function isAllowedImageFile(file: File): boolean {
  const mime = file.type.toLowerCase();
  if (mime && ACCEPTED_MIME_TYPES.has(mime)) {
    return true;
  }
  const name = file.name.toLowerCase();
  return /\.(jpe?g|png|webp)$/.test(name);
}

interface CameraCaptureProps {
  onCapture: (imageDataUrl: string) => void;
  onMultiCapture?: (imageDataUrl: string) => void;
  onReset?: () => void;
  scanning?: boolean;
  faceResults?: FaceResult[];
  onDetectFaceLive?: (video: HTMLVideoElement) => Promise<{ x: number; y: number; width: number; height: number } | null>;
}

export default function CameraCapture({
  onCapture,
  onMultiCapture,
  onReset,
  scanning,
  faceResults = [],
  onDetectFaceLive,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewImgRef = useRef<HTMLImageElement>(null);

  const [streaming, setStreaming] = useState(false);
  const [streamError, setStreamError] = useState("");
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [previewNonce, setPreviewNonce] = useState(0);

  const [liveFaceBox, setLiveFaceBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const targetFaceBoxRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const currentFaceBoxRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);

  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [lightingLevel, setLightingLevel] = useState<"ok" | "low" | "high" | null>(null);
  const [autoScanEnabled, setAutoScanEnabled] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const faceDetectedSinceRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const isMirrored = facingMode === "user" && !uploadPreviewUrl;

  const stopTracks = useCallback(() => {
    const video = videoRef.current;
    if (video?.srcObject) {
      (video.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
    setStreaming(false);
    setTorchSupported(false);
    setTorchOn(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopTracks();
    setStreamError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStreaming(true);

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          const capabilities = (videoTrack.getCapabilities ? videoTrack.getCapabilities() : {}) as { torch?: boolean };
          if (capabilities.torch) {
            setTorchSupported(true);
          }
        }
      }
    } catch {
      if (facingMode === "environment") {
        setFacingMode("user");
        setCameraNotice("Não foi possível acessar a câmera traseira.");
      } else {
        setStreamError("Acesso à câmera bloqueado. Por favor, verifique as permissões.");
      }
    }
  }, [facingMode, stopTracks]);

  const handleResetCamera = useCallback(() => {
    setUploadPreviewUrl(null);
    setUploadError("");
    setStreamError("");
    setLiveFaceBox(null);
    setCountdown(null);
    faceDetectedSinceRef.current = null;
    if (onReset) {
      onReset();
    }
    void startCamera();
  }, [onReset, startCamera]);

  const toggleTorch = useCallback(async () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        try {
          const nextState = !torchOn;
          await (videoTrack.applyConstraints as any)({
            advanced: [{ torch: nextState }],
          });
          setTorchOn(nextState);
        } catch (e) {
          console.warn("Falha ao acionar flash da câmera:", e);
        }
      }
    }
  }, [torchOn]);

  useEffect(() => {
    void startCamera();
    return () => {
      stopTracks();
    };
  }, [startCamera, stopTracks]);

  useEffect(() => {
    setUploadPreviewUrl(null);
  }, [facingMode]);

  useEffect(() => {
    if (faceResults.length === 0 && !scanning && uploadPreviewUrl) {
    }
  }, [faceResults, scanning, uploadPreviewUrl]);

  useEffect(() => {
    if (!streaming || uploadPreviewUrl || !onDetectFaceLive || faceResults.length > 0) {
      setLiveFaceBox(null);
      return;
    }

    let isSubscribed = true;
    let isDetecting = false;

    const interval = setInterval(async () => {
      if (videoRef.current && !isDetecting && videoRef.current.readyState >= 2) {
        isDetecting = true;
        try {
          const box = await onDetectFaceLive(videoRef.current);
          if (isSubscribed) {
            setLiveFaceBox(box);

            if (box && autoScanEnabled && !scanning && !uploadPreviewUrl && faceResults.length === 0) {
              if (!faceDetectedSinceRef.current) {
                faceDetectedSinceRef.current = Date.now();
                setCountdown(3);
              } else {
                const elapsed = Date.now() - faceDetectedSinceRef.current;
                if (elapsed >= 3000) {
                  faceDetectedSinceRef.current = null;
                  setCountdown(null);
                  capture();
                } else if (elapsed >= 2000) {
                  setCountdown(1);
                } else if (elapsed >= 1000) {
                  setCountdown(2);
                }
              }
            } else if (!box) {
              faceDetectedSinceRef.current = null;
              setCountdown(null);
            }
          }
        } catch {
        } finally {
          isDetecting = false;
        }
      }
    }, 120);

    return () => {
      isSubscribed = false;
      clearInterval(interval);
    };
  }, [streaming, uploadPreviewUrl, onDetectFaceLive, faceResults.length]);

  useEffect(() => {
    if (!streaming || uploadPreviewUrl) {
      setLightingLevel(null);
      return;
    }

    const checkCanvas = document.createElement("canvas");
    checkCanvas.width = 64;
    checkCanvas.height = 48;
    const checkCtx = checkCanvas.getContext("2d", { willReadFrequently: true });

    const intervalId = setInterval(() => {
      if (videoRef.current && checkCtx && videoRef.current.readyState >= 2) {
        checkCtx.drawImage(videoRef.current, 0, 0, 64, 48);
        const imgData = checkCtx.getImageData(0, 0, 64, 48);
        const data = imgData.data;
        let totalBrightness = 0;
        const totalPixels = data.length / 4;

        for (let i = 0; i < data.length; i += 4) {
          totalBrightness += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }

        const avgBrightness = totalBrightness / totalPixels;

        if (avgBrightness < 45) {
          setLightingLevel("low");
        } else if (avgBrightness > 215) {
          setLightingLevel("high");
        } else {
          setLightingLevel("ok");
        }
      }
    }, 1200);

    return () => {
      clearInterval(intervalId);
    };
  }, [streaming, uploadPreviewUrl]);

  const drawCornerTarget = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
    cornerLen = 22,
    radius = 8
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Canto Superior Esquerdo
    ctx.beginPath();
    ctx.moveTo(x, y + cornerLen);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.lineTo(x + cornerLen, y);
    ctx.stroke();

    // Canto Superior Direito
    ctx.beginPath();
    ctx.moveTo(x + width - cornerLen, y);
    ctx.lineTo(x + width - radius, y);
    ctx.arcTo(x + width, y, x + width, y + radius, radius);
    ctx.lineTo(x + width, y + cornerLen);
    ctx.stroke();

    // Canto Inferior Esquerdo
    ctx.beginPath();
    ctx.moveTo(x, y + height - cornerLen);
    ctx.lineTo(x, y + height - radius);
    ctx.arcTo(x, y + height, x + radius, y + height, radius);
    ctx.lineTo(x + cornerLen, y + height);
    ctx.stroke();

    // Canto Inferior Direito
    ctx.beginPath();
    ctx.moveTo(x + width - cornerLen, y + height);
    ctx.lineTo(x + width - radius, y + height);
    ctx.arcTo(x + width, y + height, x + width, y + height - radius, radius);
    ctx.lineTo(x + width, y + height - cornerLen);
    ctx.stroke();
  };

  useEffect(() => {
    if (overlayRef.current) {
      const overlay = overlayRef.current;
      const ctx = overlay.getContext("2d");
      if (ctx) {
        const imgEl = previewImgRef.current;
        const useStatic = uploadPreviewUrl && imgEl?.complete && imgEl.naturalWidth > 0;

        let vw = 640;
        let vh = 480;
        if (useStatic && imgEl) {
          vw = imgEl.naturalWidth;
          vh = imgEl.naturalHeight;
        } else if (videoRef.current) {
          vw = videoRef.current.videoWidth || 640;
          vh = videoRef.current.videoHeight || 480;
        }

        overlay.width = vw;
        overlay.height = vh;
        ctx.clearRect(0, 0, vw, vh);

        if (!uploadPreviewUrl && liveFaceBox && faceResults.length === 0) {
          const { x, y, width, height } = liveFaceBox;
          const displayX = isMirrored ? vw - (x + width) : x;

          drawCornerTarget(ctx, displayX, y, width, height, "#ffffff", Math.min(22, width * 0.25));

          ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(displayX, y, width, height);
          ctx.setLineDash([]);
        }

        if (faceResults && faceResults.length > 0) {
          faceResults.forEach((result) => {
            const { x, y, width, height } = result.box;
            const isMatch = result.person !== null;
            const color = isMatch ? "#3FAB37" : "#E40F18";
            const bgBadgeColor = isMatch ? "rgba(63, 171, 55, 0.95)" : "rgba(228, 15, 24, 0.95)";

            ctx.fillStyle = isMatch ? "rgba(63, 171, 55, 0.08)" : "rgba(228, 15, 24, 0.08)";
            ctx.fillRect(x, y, width, height);

            drawCornerTarget(ctx, x, y, width, height, color, Math.min(26, width * 0.25));

            const label = isMatch
              ? `${result.person!.name} (${distanceToSimilarityPercent(result.distance)}%)`
              : "Não Identificado";

            ctx.font = "bold 13px Arial, sans-serif";
            const textWidth = ctx.measureText(label).width;
            const badgeW = textWidth + 16;
            const badgeH = 24;
            const badgeX = Math.max(0, x);
            const badgeY = y > badgeH + 6 ? y - badgeH - 6 : y + 6;

            ctx.fillStyle = bgBadgeColor;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 5) : ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
            ctx.fill();

            ctx.fillStyle = "#ffffff";
            ctx.fillText(label, badgeX + 8, badgeY + 16);
          });
        }
      }
    }
  }, [faceResults, uploadPreviewUrl, previewNonce, liveFaceBox, isMirrored]);

  const dispatchImage = (dataUrl: string) => {
    if (onMultiCapture) {
      onMultiCapture(dataUrl);
    } else {
      onCapture(dataUrl);
    }
  };

  const capture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        if (isMirrored) {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        setUploadPreviewUrl(dataUrl);
        dispatchImage(dataUrl);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setUploadError("");

    if (file) {
      if (isAllowedImageFile(file)) {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result;
          if (typeof dataUrl === "string") {
            setUploadPreviewUrl(dataUrl);
            dispatchImage(dataUrl);
          }
        };
        reader.onerror = () => {
          setUploadError("Falha ao ler o arquivo selecionado.");
        };
        reader.readAsDataURL(file);
      } else {
        setUploadError("Formato de imagem não suportado. Utilize JPG, PNG ou WEBP.");
      }
    }
  };

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
      {/* Controles superiores sobrepostos ou junto da seleção da câmera */}
      <Box
        sx={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          px: 0.5,
        }}
      >
        <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
          <Box sx={{ display: "inline-flex" }}>
            <Button
              variant={facingMode === "user" ? "contained" : "text"}
              onClick={() => setFacingMode("user")}
              disabled={scanning}
              disableElevation
              sx={{
                bgcolor: facingMode === "user" ? "primary.main" : "action.hover",
                color: facingMode === "user" ? "#ffffff" : "text.primary",
                borderRadius: "999px 0 0 999px",
                px: 2.5,
                py: 0.8,
                fontWeight: 600,
                fontSize: "0.85rem",
                "&:hover": {
                  bgcolor: facingMode === "user" ? "primary.dark" : "action.selected",
                },
              }}
            >
              Frontal
            </Button>
            <Button
              variant={facingMode === "environment" ? "contained" : "text"}
              onClick={() => setFacingMode("environment")}
              disabled={scanning}
              disableElevation
              sx={{
                bgcolor: facingMode === "environment" ? "primary.main" : "action.hover",
                color: facingMode === "environment" ? "#ffffff" : "text.primary",
                borderRadius: "0 999px 999px 0",
                px: 2.5,
                py: 0.8,
                fontWeight: 600,
                fontSize: "0.85rem",
                "&:hover": {
                  bgcolor: facingMode === "environment" ? "primary.dark" : "action.selected",
                },
              }}
            >
              Traseira
            </Button>
          </Box>

          {torchSupported && (
            <Tooltip title={torchOn ? "Desligar Flash" : "Ligar Flash"}>
              <IconButton
                size="small"
                onClick={() => void toggleTorch()}
                sx={{
                  bgcolor: torchOn ? "warning.main" : "action.hover",
                  color: torchOn ? "#000000" : "text.secondary",
                  borderRadius: "50%",
                  p: 1.1,
                  "&:hover": {
                    bgcolor: torchOn ? "warning.dark" : "action.selected",
                  },
                }}
              >
                {torchOn ? <FlashOn fontSize="small" /> : <FlashOff fontSize="small" />}
              </IconButton>
            </Tooltip>
          )}
        </Box>

        <Tooltip title="Reiniciar Câmera">
          <IconButton
            size="small"
            onClick={handleResetCamera}
            sx={{
              bgcolor: "action.hover",
              color: "text.secondary",
              borderRadius: "50%",
              p: 1.1,
              "&:hover": {
                color: "text.primary",
                bgcolor: "action.selected",
              },
            }}
          >
            <Refresh fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Paper
        elevation={0}
        sx={{
          position: "relative",
          width: "100%",
          aspectRatio: "4/3",
          overflow: "hidden",
          borderRadius: 3,
          bgcolor: "black",
          border: 0,
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: isMirrored ? "scaleX(-1)" : "none",
            display: uploadPreviewUrl ? "none" : "block",
          }}
        />

        {uploadPreviewUrl && (
          <Box
            component="img"
            ref={previewImgRef}
            src={uploadPreviewUrl}
            alt="Imagem analisada"
            onLoad={() => setPreviewNonce((n) => n + 1)}
            sx={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              bgcolor: "black",
            }}
          />
        )}

        <canvas
          ref={overlayRef}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
        <canvas ref={canvasRef} style={{ display: "none" }} />

        {!uploadPreviewUrl && facingMode === "user" && faceResults.length === 0 && !liveFaceBox && (
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: "48%",
              height: "64%",
              border: "1.5px dashed rgba(255, 255, 255, 0.4)",
              borderRadius: "50%",
              pointerEvents: "none",
              zIndex: 8,
              transition: "all 0.3s ease",
              "&::before, &::after": {
                content: '""',
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
                width: 12,
                height: 2,
                bgcolor: "rgba(255, 255, 255, 0.6)",
              },
              "&::before": { top: -1 },
              "&::after": { bottom: -1 },
            }}
          />
        )}

        {countdown !== null && !uploadPreviewUrl && (
          <Box
            sx={{
              position: "absolute",
              top: 16,
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 20,
              bgcolor: "rgba(0, 0, 0, 0.72)",
              color: "#ffffff",
              backdropFilter: "blur(8px)",
              px: 2.2,
              py: 0.8,
              borderRadius: "999px",
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
              animation: "pulse 1s infinite alternate",
              "@keyframes pulse": {
                "0%": { transform: "translateX(-50%) scale(0.98)" },
                "100%": { transform: "translateX(-50%) scale(1.02)" },
              },
            }}
          >
            <PhotoCamera
              sx={{
                fontSize: 18,
                color: "#ef4444",
                animation: "recordBlink 1s infinite alternate",
                "@keyframes recordBlink": {
                  "0%": { opacity: 0.4 },
                  "100%": { opacity: 1 },
                },
              }}
            />
            <Typography variant="body2" fontWeight={800} sx={{ letterSpacing: 0.3 }}>
              Tirando foto em {countdown}s...
            </Typography>
          </Box>
        )}

        {lightingLevel && !uploadPreviewUrl && (
          <Box
            sx={{
              position: "absolute",
              bottom: 12,
              left: 12,
              zIndex: 15,
              pointerEvents: "none",
            }}
          >
            {lightingLevel === "low" && (
              <Chip
                size="small"
                icon={<Nightlight sx={{ fontSize: "14px !important", color: "#ffffff !important" }} />}
                label="Pouca luz"
                sx={{
                  bgcolor: "rgba(234, 88, 12, 0.85)",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "0.72rem",
                  backdropFilter: "blur(4px)",
                }}
              />
            )}
            {lightingLevel === "high" && (
              <Chip
                size="small"
                icon={<WbSunny sx={{ fontSize: "14px !important", color: "#ffffff !important" }} />}
                label="Luz excessiva"
                sx={{
                  bgcolor: "rgba(234, 179, 8, 0.85)",
                  color: "#000000",
                  fontWeight: 600,
                  fontSize: "0.72rem",
                  backdropFilter: "blur(4px)",
                }}
              />
            )}
            {lightingLevel === "ok" && (
              <Chip
                size="small"
                icon={<CheckCircle sx={{ fontSize: "14px !important", color: "#ffffff !important" }} />}
                label="Iluminação ideal"
                sx={{
                  bgcolor: "rgba(34, 197, 94, 0.85)",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "0.72rem",
                  backdropFilter: "blur(4px)",
                }}
              />
            )}
          </Box>
        )}

        {streamError && (
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              p: 2,
              bgcolor: "rgba(0,0,0,0.8)",
            }}
          >
            <Alert severity="error">{streamError}</Alert>
          </Box>
        )}
      </Paper>

      {cameraNotice && <Alert severity="info">{cameraNotice}</Alert>}
      {uploadError && <Alert severity="error">{uploadError}</Alert>}

      <Stack direction="row" spacing={2} justifyContent="center" sx={{ width: "100%", pt: 1 }}>
        {faceResults.length > 0 || uploadPreviewUrl ? (
          <Button
            variant="contained"
            color="primary"
            size="large"
            disableElevation
            startIcon={<Refresh />}
            onClick={handleResetCamera}
            disabled={scanning}
            sx={{
              flex: 1,
              maxWidth: 240,
              py: 1.3,
              fontWeight: "bold",
              borderRadius: 2.5,
            }}
          >
            Nova Leitura Facial
          </Button>
        ) : (
          <Button
            variant="contained"
            color="primary"
            size="large"
            disableElevation
            startIcon={<PhotoCamera />}
            onClick={capture}
            disabled={!streaming || scanning}
            sx={{
              flex: 1,
              maxWidth: 240,
              py: 1.3,
              fontWeight: "bold",
              borderRadius: 2.5,
            }}
          >
            {scanning ? "Analisando..." : "Identificar Rosto"}
          </Button>
        )}

        <Button
          variant="text"
          startIcon={<UploadFile />}
          onClick={() => fileInputRef.current?.click()}
          disabled={scanning}
          sx={{
            bgcolor: "action.hover",
            color: "text.primary",
            px: 2.5,
            py: 1.3,
            fontWeight: 600,
            borderRadius: 2.5,
            "&:hover": {
              bgcolor: "action.selected",
            },
          }}
        >
          {uploadPreviewUrl ? "Trocar Foto" : "Enviar Foto"}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={handleFileChange}
        />
      </Stack>
    </Box>
  );
}
